import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";

export interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  content: string;
  type: "text" | "image" | "file" | "ai";
  timestamp: Date;
}

interface ActiveUser {
  userId: string;
  username: string;
}

interface Reaction {
  messageId: string;
  userId: string;
  username: string;
  emoji: string;
}

interface TypingUser {
  userId: string;
  username: string;
}

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";

export function useSocket(token: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [reactions, setReactions] = useState<Map<string, Reaction[]>>(new Map());
  const currentRoomRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      console.log("Connected to ChatStream server");
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
      console.log("Disconnected from ChatStream server");
    });

    socket.on("new_message", (message: ChatMessage) => {
      setMessages((prev) => [...prev, { ...message, timestamp: new Date(message.timestamp) }]);
    });

    socket.on("active_users", (users: ActiveUser[]) => {
      setActiveUsers(users);
    });

    socket.on("user_joined", (user: ActiveUser) => {
      setActiveUsers((prev) => {
        if (prev.some((u) => u.userId === user.userId)) return prev;
        return [...prev, user];
      });
    });

    socket.on("user_left", (user: { userId: string }) => {
      setActiveUsers((prev) => prev.filter((u) => u.userId !== user.userId));
    });

    socket.on("user_typing", (user: TypingUser) => {
      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === user.userId)) return prev;
        return [...prev, user];
      });
    });

    socket.on("user_stop_typing", (user: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== user.userId));
    });

    socket.on("message_reaction", (reaction: Reaction) => {
      setReactions((prev) => {
        const updated = new Map(prev);
        const existing = updated.get(reaction.messageId) || [];
        updated.set(reaction.messageId, [...existing, reaction]);
        return updated;
      });
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  const joinRoom = useCallback((roomId: string) => {
    if (currentRoomRef.current) {
      socketRef.current?.emit("leave_room", currentRoomRef.current);
    }
    currentRoomRef.current = roomId;
    setMessages([]);
    setTypingUsers([]);
    socketRef.current?.emit("join_room", roomId);
  }, []);

  const leaveRoom = useCallback((roomId: string) => {
    socketRef.current?.emit("leave_room", roomId);
    currentRoomRef.current = null;
  }, []);

  const sendMessage = useCallback(
    (content: string, roomId: string, userId: string, username: string) => {
      const message: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        roomId,
        userId,
        username,
        content,
        type: "text",
        timestamp: new Date(),
      };
      socketRef.current?.emit("send_message", message);
    },
    []
  );

  const startTyping = useCallback((roomId: string) => {
    socketRef.current?.emit("typing_start", roomId);
  }, []);

  const stopTyping = useCallback((roomId: string) => {
    socketRef.current?.emit("typing_stop", roomId);
  }, []);

  const addReaction = useCallback((messageId: string, roomId: string, emoji: string) => {
    socketRef.current?.emit("reaction", { messageId, roomId, emoji });
  }, []);

  return {
    isConnected,
    messages,
    activeUsers,
    typingUsers,
    reactions,
    joinRoom,
    leaveRoom,
    sendMessage,
    startTyping,
    stopTyping,
    addReaction,
  };
}
