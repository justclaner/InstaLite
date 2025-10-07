import { useState, useEffect } from "react";
import { RxCross1 } from "react-icons/rx";
import axios from "axios";
import { serverUrl, socket } from "../../../config";
import MakeGroupChatFriend from "./MakeGroupChatFriend";
import { useAuth } from "../../context/AuthContext";

const MakeGroupChat = ({ onClose }) => {
  const [allFriends, setAllFriends] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [error, setError] = useState("");
  const { userId } = useAuth();

  // Load your friends on mount
  useEffect(() => {
    const loadFriends = async () => {
      try {
        const { data } = await axios.get(
          `${serverUrl}/friends/get/${userId}`
        );
        if (!data.success) {
          setError("Could not load friends.");
          return;
        }
        if (data.friends.length < 2) {
          setError("You need at least two friends to start a group chat.");
        }
        setAllFriends(data.friends);
      } catch (e) {
        console.error("Error loading friends:", e);
        setError("An error occurred while fetching your friends.");
      }
    };

    loadFriends();
  }, []);


  // When you select someone from the dropdown
  const handleSelect = (e) => {
    const idx = Number(e.target.value);
    if (idx < 0) return;
    const friend = allFriends[idx];

    if (selectedFriends.some((f) => f.user_id === friend.user_id)) {
      setError(`${friend.username} is already selected.`);
    } else {
      setSelectedFriends((prev) => [...prev, friend]);
      setError("");
    }
    e.target.selectedIndex = 0; // reset to placeholder
  };

  // Remove a friend from selection
  const handleRemove = (userId) => {
    setSelectedFriends((prev) =>
      prev.filter((f) => f.user_id !== userId)
    );
  };

  // Submit: emit the create‐group event
  const createGroupChat = async () => {
    try {
      const userIds = [userId, ...selectedFriends.map((f) => f.user_id)];
      socket.emit("groupchat:creating", { userIds });
      onClose();
    } catch (e) {
      console.error("Error creating group chat:", e);
      setError("Failed to create group chat. Try again.");
    }
  };

  return (

    <div>
      {/* Close button */}
      <button
        aria-label="Close"
        onClick={onClose}
        className="
          fixed top-[60px] right-0 m-3
          text-3xl text-neutral-300
          hover:opacity-30 active:opacity-60">
        <RxCross1 />
      </button>

      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black opacity-80"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="
          fixed left-[30%] top-[15%] right-[30%]
          bg-white dark:bg-gray-800
          border-2 rounded-xl p-5
          flex flex-col items-center gap-4 ">

        <h1 className="text-xl text-gray-900 dark:text-gray-100">
          Make a group chat
        </h1>

        <div className="flex w-full justify-between gap-4">
          {/* Friends Dropdown */}
          <div className="flex flex-col w-[40%]">
            <span className="mb-1 text-xl">Friends List</span>
            <select
              onChange={handleSelect}
              className="
                border-2 rounded-md
                bg-white dark:bg-gray-700
                text-gray-900 dark:text-gray-100">
              <option value="-1" disabled selected hidden>
                select a friend...
              </option>
              {allFriends.map((f, idx) => (
                <option key={f.user_id} value={idx}>
                  {f.username}
                </option>
              ))}
            </select>
          </div>

          {/* Selected Friends */}
          <div className="flex flex-col w-[50%]">
            <span className="mb-1 text-xl">Selected Friends</span>
            <div
              className="
                h-[200px] w-full
                overflow-y-auto
                border-2 rounded-md
                bg-white dark:bg-gray-700">
              {selectedFriends.map((f) => (
                <MakeGroupChatFriend
                  key={f.user_id}
                  userId={f.user_id}
                  username={f.username}
                  onRemove={handleRemove}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Create button */}
        <button
          onClick={createGroupChat}
          disabled={selectedFriends.length < 1}
          className="
            px-2 py-1 border-2 rounded-xl
            bg-white dark:bg-gray-700
            text-gray-900 dark:text-gray-100
            hover:bg-neutral-300 dark:hover:bg-gray-600
            disabled:opacity-50">
          Create Chat
        </button>

        {/* Error */}
        {error && (
          <p className="text-red-500 text-center">{error}</p>
        )}
      </div>
    </div>
  );
};

export default MakeGroupChat;
