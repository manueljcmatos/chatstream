import { useRef, useEffect } from "react";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { Users, Bot, Hash, Lock } from "lucide-react";
import type { ChatMessage } from "../hooks/useSocket";

interface Reaction {
  messageId: string;
  userId: string;
  username: string;
  emoji: string;
}

interface Room {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
}

interface User {
  id: string;
  username: string;
}

interface TypingUser {
  userId: string;
  username: string;
}

interface ChatProps {
  room: Room;
  user: User;
  messages: ChatMessage[];
  typingUsers: TypingUser[];
  reactions: Map<string, Reaction[]>;
  onSendMessage: (content: string) => void;
  onStartTyping: () => void;
  onStopTyping: () => void;
  onAddReaction: (messageId: string, emoji: string) => void;
}

export function Chat({
  room,
  user,
  messages,
  typingUsers,
  reactions,
  onSendMessage,
  onStartTyping,
  onStopTyping,
  onAddReaction,
}: ChatProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const otherTyping = typingUsers.filter((u) => u.userId !== user.id);

  return (
    <div className="flex flex-col h-full">
      {/* Room Header */}
      <div className="h-14 border-b flex items-center justify-between px-4 bg-white dark:bg-gray-800 shrink-0">
        <div className="flex items-center gap-2">
          {room.isPrivate ? (
            <Lock size={18} className="text-gray-400" />
          ) : (
            <Hash size={18} className="text-gray-400" />
          )}
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-gray-100">
              {room.name}
            </h2>
            {room.description && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">
                {room.description}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <Bot size={16} className="text-emerald-500" />
            <span className="text-xs">@ai enabled</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <Users size={16} />
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Hash size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
              <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-1">
                Welcome to #{room.name}
              </h3>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                This is the start of the conversation. Say hello!
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                Tip: Type <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">@ai your question</code> to ask the AI assistant
              </p>
            </div>
          </div>
        ) : (
          <MessageList
            messages={messages}
            currentUserId={user.id}
            reactions={reactions}
            onAddReaction={onAddReaction}
          />
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator */}
      {otherTyping.length > 0 && (
        <div className="px-4 py-1 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-2">
            <div className="typing-indicator">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
            <span>
              {otherTyping.length === 1
                ? `${otherTyping[0].username} is typing...`
                : otherTyping.length === 2
                  ? `${otherTyping[0].username} and ${otherTyping[1].username} are typing...`
                  : "Several people are typing..."}
            </span>
          </div>
        </div>
      )}

      {/* Message Input */}
      <MessageInput
        onSendMessage={onSendMessage}
        onStartTyping={onStartTyping}
        onStopTyping={onStopTyping}
        roomName={room.name}
      />
    </div>
  );
}
