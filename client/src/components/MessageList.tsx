import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Bot, SmilePlus } from "lucide-react";
import type { ChatMessage } from "../hooks/useSocket";

interface Reaction {
  messageId: string;
  userId: string;
  username: string;
  emoji: string;
}

interface MessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  reactions: Map<string, Reaction[]>;
  onAddReaction: (messageId: string, emoji: string) => void;
}

const QUICK_REACTIONS = ["👍", "❤️", "😂", "🎉", "🤔", "👀"];

function MessageBubble({
  message,
  isOwn,
  reactions,
  onAddReaction,
  showAvatar,
}: {
  message: ChatMessage;
  isOwn: boolean;
  reactions: Reaction[];
  onAddReaction: (emoji: string) => void;
  showAvatar: boolean;
}) {
  const [showReactions, setShowReactions] = useState(false);
  const isAI = message.type === "ai";

  // Group reactions by emoji
  const groupedReactions = reactions.reduce(
    (acc, r) => {
      acc[r.emoji] = (acc[r.emoji] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const timeStr = formatDistanceToNow(new Date(message.timestamp), {
    addSuffix: true,
  });

  return (
    <div
      className={`flex gap-2 group ${isOwn ? "flex-row-reverse" : "flex-row"}`}
      onMouseLeave={() => setShowReactions(false)}
    >
      {/* Avatar */}
      {showAvatar && !isOwn ? (
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-medium ${
            isAI
              ? "bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300"
              : "bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300"
          }`}
        >
          {isAI ? <Bot size={16} /> : message.username[0].toUpperCase()}
        </div>
      ) : !isOwn ? (
        <div className="w-8 shrink-0" />
      ) : null}

      {/* Message Content */}
      <div className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
        {showAvatar && !isOwn && (
          <span
            className={`text-xs font-medium mb-0.5 ${
              isAI
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {message.username}
          </span>
        )}

        <div className="relative">
          <div
            className={`message-bubble ${
              isOwn
                ? "message-own"
                : isAI
                  ? "message-ai"
                  : "message-other"
            }`}
          >
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          </div>

          {/* Reaction button */}
          <button
            onClick={() => setShowReactions(!showReactions)}
            className={`absolute top-1/2 -translate-y-1/2 ${
              isOwn ? "-left-8" : "-right-8"
            } opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700`}
          >
            <SmilePlus size={14} className="text-gray-400" />
          </button>

          {/* Reaction picker */}
          {showReactions && (
            <div
              className={`absolute bottom-full mb-1 ${
                isOwn ? "right-0" : "left-0"
              } bg-white dark:bg-gray-800 border rounded-lg shadow-lg p-1 flex gap-0.5 z-10`}
            >
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => {
                    onAddReaction(emoji);
                    setShowReactions(false);
                  }}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-sm transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grouped reactions display */}
        {Object.keys(groupedReactions).length > 0 && (
          <div className="flex gap-1 mt-0.5">
            {Object.entries(groupedReactions).map(([emoji, count]) => (
              <button
                key={emoji}
                onClick={() => onAddReaction(emoji)}
                className="flex items-center gap-0.5 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded-full text-xs hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <span>{emoji}</span>
                <span className="text-gray-500 dark:text-gray-400">{count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <span className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {timeStr}
        </span>
      </div>
    </div>
  );
}

export function MessageList({
  messages,
  currentUserId,
  reactions,
  onAddReaction,
}: MessageListProps) {
  return (
    <div className="space-y-1">
      {messages.map((message, index) => {
        const isOwn = message.userId === currentUserId;
        const prevMessage = index > 0 ? messages[index - 1] : null;
        const showAvatar =
          !prevMessage ||
          prevMessage.userId !== message.userId ||
          new Date(message.timestamp).getTime() -
            new Date(prevMessage.timestamp).getTime() >
            60000;

        return (
          <div key={message.id} className={showAvatar && index > 0 ? "mt-3" : ""}>
            <MessageBubble
              message={message}
              isOwn={isOwn}
              reactions={reactions.get(message.id) || []}
              onAddReaction={(emoji) => onAddReaction(message.id, emoji)}
              showAvatar={showAvatar}
            />
          </div>
        );
      })}
    </div>
  );
}
