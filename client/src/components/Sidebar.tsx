import { useState, useEffect, useCallback } from "react";
import { Hash, Lock, Plus, Search, Users, X } from "lucide-react";

interface Room {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  memberCount: number;
}

interface ActiveUser {
  userId: string;
  username: string;
}

interface SidebarProps {
  currentRoom: Room | null;
  onRoomSelect: (room: Room) => void;
  activeUsers: ActiveUser[];
  token: string | null;
}

const API_URL = import.meta.env.VITE_API_URL || "";

export function Sidebar({
  currentRoom,
  onRoomSelect,
  activeUsers,
  token,
}: SidebarProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDescription, setNewRoomDescription] = useState("");
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const fetchRooms = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/rooms`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRooms(data.rooms);
      }
    } catch (error) {
      console.error("Failed to fetch rooms:", error);
    }
  }, [token]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim() || !token) return;

    setIsCreating(true);
    try {
      const res = await fetch(`${API_URL}/api/rooms`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newRoomName.trim(),
          description: newRoomDescription.trim(),
          isPrivate: newRoomPrivate,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setRooms((prev) => [...prev, data.room]);
        setShowCreateModal(false);
        setNewRoomName("");
        setNewRoomDescription("");
        setNewRoomPrivate(false);
        onRoomSelect(data.room);
      }
    } catch (error) {
      console.error("Failed to create room:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const filteredRooms = rooms.filter((room) =>
    room.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full w-72">
      {/* Search */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search rooms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-9 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Rooms List */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="flex items-center justify-between px-2 py-1 mb-1">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Rooms
          </span>
          <button
            onClick={() => setShowCreateModal(true)}
            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Create room"
          >
            <Plus size={14} className="text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {filteredRooms.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-gray-400 dark:text-gray-500">
              {searchQuery ? "No rooms found" : "No rooms available"}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredRooms.map((room) => (
              <button
                key={room.id}
                onClick={() => onRoomSelect(room)}
                className={`sidebar-item w-full text-left ${
                  currentRoom?.id === room.id ? "sidebar-item-active" : ""
                }`}
              >
                {room.isPrivate ? (
                  <Lock size={16} className="text-gray-400 shrink-0" />
                ) : (
                  <Hash size={16} className="text-gray-400 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{room.name}</p>
                  {room.description && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
                      {room.description}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active Users */}
      <div className="border-t p-2">
        <div className="flex items-center gap-1.5 px-2 py-1 mb-1">
          <Users size={14} className="text-gray-500 dark:text-gray-400" />
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Online ({activeUsers.length})
          </span>
        </div>
        <div className="space-y-0.5 max-h-32 overflow-y-auto">
          {activeUsers.map((user) => (
            <div
              key={user.userId}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            >
              <div className="relative">
                <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-xs font-medium text-primary-700 dark:text-primary-300">
                  {user.username[0].toUpperCase()}
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-gray-800" />
              </div>
              <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                {user.username}
              </span>
            </div>
          ))}
          {activeUsers.length === 0 && (
            <p className="text-xs text-gray-400 dark:text-gray-500 px-3 py-1">
              No users online
            </p>
          )}
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">Create Room</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Room Name
                </label>
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="input-field"
                  placeholder="e.g., project-updates"
                  required
                  minLength={2}
                  maxLength={50}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={newRoomDescription}
                  onChange={(e) => setNewRoomDescription(e.target.value)}
                  className="input-field"
                  placeholder="What is this room about?"
                  maxLength={200}
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newRoomPrivate}
                  onChange={(e) => setNewRoomPrivate(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Private room (invite only)
                </span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || !newRoomName.trim()}
                  className="btn-primary flex-1"
                >
                  {isCreating ? "Creating..." : "Create Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
