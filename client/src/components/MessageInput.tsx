import { useState, useRef, useCallback, useEffect } from "react";
import { Send, Paperclip, Smile } from "lucide-react";

interface MessageInputProps {
  onSendMessage: (content: string) => void;
  onStartTyping: () => void;
  onStopTyping: () => void;
  roomName: string;
}

const EMOJI_SHORTCUTS: Record<string, string> = {
  ":)": "😊",
  ":(": "😞",
  ":D": "😄",
  ";)": "😉",
  "<3": "❤️",
  ":thumbsup:": "👍",
  ":fire:": "🔥",
  ":rocket:": "🚀",
};

export function MessageInput({
  onSendMessage,
  onStartTyping,
  onStopTyping,
  roomName,
}: MessageInputProps) {
  const [content, setContent] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, [roomName]);

  const handleTyping = useCallback(() => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onStartTyping();
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onStopTyping();
    }, 2000);
  }, [onStartTyping, onStopTyping]);

  const handleSubmit = useCallback(() => {
    const trimmed = content.trim();
    if (!trimmed) return;

    // Replace emoji shortcuts
    let processed = trimmed;
    for (const [shortcut, emoji] of Object.entries(EMOJI_SHORTCUTS)) {
      processed = processed.replaceAll(shortcut, emoji);
    }

    onSendMessage(processed);
    setContent("");

    // Stop typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    isTypingRef.current = false;
    onStopTyping();

    // Re-focus input
    inputRef.current?.focus();
  }, [content, onSendMessage, onStopTyping]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    handleTyping();
  };

  const commonEmojis = ["😊", "😂", "❤️", "👍", "🎉", "🔥", "🚀", "💯", "✅", "👀", "🤔", "😎"];

  return (
    <div className="border-t bg-white dark:bg-gray-800 p-3">
      {/* Emoji Picker */}
      {showEmoji && (
        <div className="mb-2 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="flex flex-wrap gap-1">
            {commonEmojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  setContent((prev) => prev + emoji);
                  inputRef.current?.focus();
                }}
                className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors text-lg"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* Attachment Button */}
        <button
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 shrink-0"
          title="Attach file"
        >
          <Paperclip size={20} />
        </button>

        {/* Emoji Button */}
        <button
          onClick={() => setShowEmoji(!showEmoji)}
          className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0 ${
            showEmoji
              ? "text-primary-500"
              : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          }`}
          title="Emoji"
        >
          <Smile size={20} />
        </button>

        {/* Input */}
        <div className="flex-1 relative">
          <textarea
            ref={inputRef}
            value={content}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={`Message #${roomName}... (Shift+Enter for new line)`}
            rows={1}
            className="input-field resize-none min-h-[40px] max-h-32 py-2.5 pr-12"
            style={{
              height: "auto",
              overflowY: content.split("\n").length > 3 ? "auto" : "hidden",
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = "auto";
              target.style.height = `${Math.min(target.scrollHeight, 128)}px`;
            }}
          />
        </div>

        {/* Send Button */}
        <button
          onClick={handleSubmit}
          disabled={!content.trim()}
          className="p-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 dark:disabled:bg-gray-600 text-white transition-colors shrink-0 disabled:cursor-not-allowed"
          title="Send message"
        >
          <Send size={18} />
        </button>
      </div>

      {/* AI Hint */}
      <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1.5 px-1">
        Type <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">@ai</code> followed by your question to ask the AI assistant
      </p>
    </div>
  );
}
