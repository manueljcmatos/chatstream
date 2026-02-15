import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { AIAssistant } from "./services/ai";

interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  content: string;
  type: "text" | "image" | "file" | "ai";
  timestamp: Date;
}

const activeUsers = new Map<
  string,
  { socketId: string; username: string; roomId: string }
>();

export function setupSocket(io: Server) {
  const ai = new AIAssistant();

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication required"));
    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "secret"
      ) as { id: string; username: string };
      socket.data.userId = decoded.id;
      socket.data.username = decoded.username;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    console.log(`User connected: ${socket.data.username}`);

    socket.on("join_room", (roomId: string) => {
      socket.join(roomId);
      activeUsers.set(socket.data.userId, {
        socketId: socket.id,
        username: socket.data.username,
        roomId,
      });
      io.to(roomId).emit("user_joined", {
        userId: socket.data.userId,
        username: socket.data.username,
      });
      io.to(roomId).emit("active_users", getActiveUsersInRoom(roomId));
    });

    socket.on("leave_room", (roomId: string) => {
      socket.leave(roomId);
      activeUsers.delete(socket.data.userId);
      io.to(roomId).emit("user_left", {
        userId: socket.data.userId,
        username: socket.data.username,
      });
    });

    socket.on("send_message", async (msg: ChatMessage) => {
      io.to(msg.roomId).emit("new_message", {
        ...msg,
        timestamp: new Date(),
      });

      // Check for AI mention
      if (msg.content.startsWith("@ai ")) {
        const query = msg.content.slice(4);
        const response = await ai.chat(query, msg.roomId);
        io.to(msg.roomId).emit("new_message", {
          id: `ai-${Date.now()}`,
          roomId: msg.roomId,
          userId: "ai-assistant",
          username: "AI Assistant",
          content: response,
          type: "ai" as const,
          timestamp: new Date(),
        });
      }
    });

    socket.on("typing_start", (roomId: string) => {
      socket.to(roomId).emit("user_typing", {
        userId: socket.data.userId,
        username: socket.data.username,
      });
    });

    socket.on("typing_stop", (roomId: string) => {
      socket.to(roomId).emit("user_stop_typing", {
        userId: socket.data.userId,
      });
    });

    socket.on(
      "reaction",
      (data: { messageId: string; roomId: string; emoji: string }) => {
        io.to(data.roomId).emit("message_reaction", {
          messageId: data.messageId,
          userId: socket.data.userId,
          username: socket.data.username,
          emoji: data.emoji,
        });
      }
    );

    socket.on("disconnect", () => {
      const user = activeUsers.get(socket.data.userId);
      if (user) {
        io.to(user.roomId).emit("user_left", {
          userId: socket.data.userId,
          username: socket.data.username,
        });
        activeUsers.delete(socket.data.userId);
      }
    });
  });
}

function getActiveUsersInRoom(roomId: string) {
  return Array.from(activeUsers.entries())
    .filter(([_, u]) => u.roomId === roomId)
    .map(([id, u]) => ({ userId: id, username: u.username }));
}
