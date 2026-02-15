import { useState, useEffect } from "react";
import { useAuth } from "./hooks/useAuth";
import { useSocket } from "./hooks/useSocket";
import { Chat } from "./components/Chat";
import { Sidebar } from "./components/Sidebar";
import { Moon, Sun, Wifi, WifiOff, LogOut, Menu, X } from "lucide-react";

interface Room {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  memberCount: number;
}

function AuthForm() {
  const { login, register, error, clearError, isLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await login(username, password);
      } else {
        await register(username, password);
      }
    } catch {
      // Error is handled in hook state
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-blue-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary-600 dark:text-primary-400 mb-2">
            ChatStream
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Real-time chat with AI assistant
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          <div className="flex mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                isLogin
                  ? "bg-white dark:bg-gray-600 shadow text-gray-900 dark:text-white"
                  : "text-gray-500 dark:text-gray-400"
              }`}
              onClick={() => {
                setIsLogin(true);
                clearError();
              }}
            >
              Sign In
            </button>
            <button
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                !isLogin
                  ? "bg-white dark:bg-gray-600 shadow text-gray-900 dark:text-white"
                  : "text-gray-500 dark:text-gray-400"
              }`}
              onClick={() => {
                setIsLogin(false);
                clearError();
              }}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="Enter your username"
                required
                minLength={3}
                maxLength={20}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Enter your password"
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full"
            >
              {isLoading
                ? "Please wait..."
                : isLogin
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { user, token, isAuthenticated, isLoading, logout } = useAuth();
  const {
    isConnected,
    messages,
    activeUsers,
    typingUsers,
    reactions,
    joinRoom,
    sendMessage,
    startTyping,
    stopTyping,
    addReaction,
  } = useSocket(token);

  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("chatstream_dark_mode");
    if (saved !== null) return saved === "true";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("chatstream_dark_mode", String(darkMode));
  }, [darkMode]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Loading ChatStream...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <AuthForm />;
  }

  const handleRoomSelect = (room: Room) => {
    setCurrentRoom(room);
    joinRoom(room.id);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <header className="h-14 border-b flex items-center justify-between px-4 bg-white dark:bg-gray-800 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 md:hidden"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <h1 className="text-lg font-bold text-primary-600 dark:text-primary-400">
            ChatStream
          </h1>
          <div className="flex items-center gap-1.5 text-xs">
            {isConnected ? (
              <>
                <Wifi size={14} className="text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Connected</span>
              </>
            ) : (
              <>
                <WifiOff size={14} className="text-red-500" />
                <span className="text-red-600 dark:text-red-400">Disconnected</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400 hidden sm:block">
            {user.username}
          </span>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-500 dark:text-gray-400"
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div
          className={`${
            sidebarOpen ? "w-72" : "w-0"
          } transition-all duration-200 overflow-hidden border-r bg-gray-50 dark:bg-gray-800/50 shrink-0`}
        >
          <Sidebar
            currentRoom={currentRoom}
            onRoomSelect={handleRoomSelect}
            activeUsers={activeUsers}
            token={token}
          />
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {currentRoom ? (
            <Chat
              room={currentRoom}
              user={user}
              messages={messages}
              typingUsers={typingUsers}
              reactions={reactions}
              onSendMessage={(content) =>
                sendMessage(content, currentRoom.id, user.id, user.username)
              }
              onStartTyping={() => startTyping(currentRoom.id)}
              onStopTyping={() => stopTyping(currentRoom.id)}
              onAddReaction={(messageId, emoji) =>
                addReaction(messageId, currentRoom.id, emoji)
              }
            />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="text-6xl mb-4 text-gray-300 dark:text-gray-600">
                  &#x1f4ac;
                </div>
                <h2 className="text-xl font-semibold text-gray-500 dark:text-gray-400 mb-2">
                  Welcome to ChatStream
                </h2>
                <p className="text-gray-400 dark:text-gray-500">
                  Select a room from the sidebar to start chatting
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
