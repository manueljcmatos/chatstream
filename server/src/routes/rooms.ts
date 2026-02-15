import { Router, Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const router = Router();

interface Room {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  createdBy: string;
  members: string[];
  createdAt: Date;
}

// In-memory store (replace with PostgreSQL in production)
const rooms = new Map<string, Room>();

// Seed default room
const defaultRoom: Room = {
  id: "general",
  name: "General",
  description: "General discussion for everyone",
  isPrivate: false,
  createdBy: "system",
  members: [],
  createdAt: new Date(),
};
rooms.set(defaultRoom.id, defaultRoom);

const createRoomSchema = z.object({
  name: z
    .string()
    .min(2, "Room name must be at least 2 characters")
    .max(50, "Room name must be at most 50 characters"),
  description: z.string().max(200).optional().default(""),
  isPrivate: z.boolean().optional().default(false),
});

// List all rooms (public + rooms user is a member of)
router.get("/", (req: Request, res: Response) => {
  const userId = req.user?.id;
  const roomList = Array.from(rooms.values())
    .filter((room) => !room.isPrivate || room.members.includes(userId || ""))
    .map(({ id, name, description, isPrivate, createdBy, members, createdAt }) => ({
      id,
      name,
      description,
      isPrivate,
      createdBy,
      memberCount: members.length,
      createdAt,
    }));

  res.json({ rooms: roomList });
});

// Create a new room
router.post("/", (req: Request, res: Response) => {
  try {
    const { name, description, isPrivate } = createRoomSchema.parse(req.body);
    const userId = req.user?.id || "unknown";

    // Check for duplicate name
    const existingRoom = Array.from(rooms.values()).find(
      (r) => r.name.toLowerCase() === name.toLowerCase()
    );
    if (existingRoom) {
      return res.status(409).json({ error: "A room with that name already exists" });
    }

    const room: Room = {
      id: uuidv4(),
      name,
      description: description || "",
      isPrivate,
      createdBy: userId,
      members: [userId],
      createdAt: new Date(),
    };

    rooms.set(room.id, room);
    res.status(201).json({ room });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get room details
router.get("/:id", (req: Request, res: Response) => {
  const room = rooms.get(req.params.id);
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  if (room.isPrivate && !room.members.includes(req.user?.id || "")) {
    return res.status(403).json({ error: "Access denied" });
  }

  res.json({ room });
});

// Join a room
router.post("/:id/join", (req: Request, res: Response) => {
  const room = rooms.get(req.params.id);
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const userId = req.user?.id || "";
  if (room.isPrivate) {
    return res.status(403).json({ error: "Cannot join private room without invitation" });
  }

  if (!room.members.includes(userId)) {
    room.members.push(userId);
  }

  res.json({ message: "Joined room successfully", room });
});

// Leave a room
router.post("/:id/leave", (req: Request, res: Response) => {
  const room = rooms.get(req.params.id);
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const userId = req.user?.id || "";
  room.members = room.members.filter((m) => m !== userId);
  res.json({ message: "Left room successfully" });
});

// Delete a room (only creator)
router.delete("/:id", (req: Request, res: Response) => {
  const room = rooms.get(req.params.id);
  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  if (room.createdBy !== req.user?.id) {
    return res.status(403).json({ error: "Only the room creator can delete this room" });
  }

  if (room.id === "general") {
    return res.status(400).json({ error: "Cannot delete the default room" });
  }

  rooms.delete(room.id);
  res.json({ message: "Room deleted successfully" });
});

export { router as roomRouter };
