import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const router = Router();

interface StoredMessage {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  content: string;
  type: "text" | "image" | "file" | "ai";
  fileName?: string;
  fileUrl?: string;
  reactions: Map<string, string[]>;
  timestamp: Date;
}

// In-memory store (replace with PostgreSQL in production)
const messages = new Map<string, StoredMessage[]>();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, process.env.UPLOAD_DIR || "./uploads");
  },
  filename: (_req, file, cb) => {
    const uniquePrefix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniquePrefix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || "10485760", 10), // 10MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
      "text/plain",
      "application/zip",
      "application/json",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
  },
});

// Get messages for a room with pagination
router.get("/:roomId", (req: Request, res: Response) => {
  const { roomId } = req.params;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
  const before = req.query.before as string | undefined;

  const roomMessages = messages.get(roomId) || [];

  let startIndex = roomMessages.length;
  if (before) {
    const beforeIndex = roomMessages.findIndex((m) => m.id === before);
    if (beforeIndex !== -1) {
      startIndex = beforeIndex;
    }
  }

  const sliceStart = Math.max(0, startIndex - limit);
  const paginatedMessages = roomMessages.slice(sliceStart, startIndex).map((msg) => ({
    ...msg,
    reactions: Object.fromEntries(msg.reactions),
  }));

  res.json({
    messages: paginatedMessages,
    hasMore: sliceStart > 0,
    cursor: paginatedMessages.length > 0 ? paginatedMessages[0].id : null,
  });
});

// Store a message (called internally or via REST)
router.post("/:roomId", (req: Request, res: Response) => {
  const { roomId } = req.params;
  const { content, type = "text" } = req.body;
  const userId = req.user?.id || "unknown";
  const username = req.user?.username || "Anonymous";

  if (!content || content.trim().length === 0) {
    return res.status(400).json({ error: "Message content is required" });
  }

  const message: StoredMessage = {
    id: uuidv4(),
    roomId,
    userId,
    username,
    content: content.trim(),
    type,
    reactions: new Map(),
    timestamp: new Date(),
  };

  if (!messages.has(roomId)) {
    messages.set(roomId, []);
  }
  messages.get(roomId)!.push(message);

  res.status(201).json({
    message: {
      ...message,
      reactions: Object.fromEntries(message.reactions),
    },
  });
});

// Upload a file to a room
router.post(
  "/:roomId/upload",
  upload.single("file"),
  (req: Request, res: Response) => {
    const { roomId } = req.params;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const userId = req.user?.id || "unknown";
    const username = req.user?.username || "Anonymous";
    const isImage = file.mimetype.startsWith("image/");

    const message: StoredMessage = {
      id: uuidv4(),
      roomId,
      userId,
      username,
      content: isImage ? "Shared an image" : `Shared a file: ${file.originalname}`,
      type: isImage ? "image" : "file",
      fileName: file.originalname,
      fileUrl: `/uploads/${file.filename}`,
      reactions: new Map(),
      timestamp: new Date(),
    };

    if (!messages.has(roomId)) {
      messages.set(roomId, []);
    }
    messages.get(roomId)!.push(message);

    res.status(201).json({
      message: {
        ...message,
        reactions: Object.fromEntries(message.reactions),
      },
    });
  }
);

// Add reaction to a message
router.post("/:roomId/:messageId/react", (req: Request, res: Response) => {
  const { roomId, messageId } = req.params;
  const { emoji } = req.body;
  const userId = req.user?.id || "unknown";

  if (!emoji) {
    return res.status(400).json({ error: "Emoji is required" });
  }

  const roomMessages = messages.get(roomId);
  if (!roomMessages) {
    return res.status(404).json({ error: "Room not found" });
  }

  const message = roomMessages.find((m) => m.id === messageId);
  if (!message) {
    return res.status(404).json({ error: "Message not found" });
  }

  const reactionUsers = message.reactions.get(emoji) || [];
  if (reactionUsers.includes(userId)) {
    // Remove reaction (toggle off)
    message.reactions.set(
      emoji,
      reactionUsers.filter((id) => id !== userId)
    );
  } else {
    // Add reaction
    reactionUsers.push(userId);
    message.reactions.set(emoji, reactionUsers);
  }

  res.json({
    reactions: Object.fromEntries(message.reactions),
  });
});

export { router as messageRouter };
