import { useState, useEffect, useCallback } from "react";
import { FaSpinner } from "react-icons/fa";
import { serverUrl, defaultImageUrl } from "../../config.js";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "axios";

const AddFriendCard = ({ friendId }) => {
  // --- local state ---
  const [user, setUser] = useState({
    username: "",
    affiliation: "",
    profile_photo_url: defaultImageUrl,
  });
  const [status, setStatus] = useState("loading");
  // "loading" | "ready" | "errorLoad" | "adding" | "added" | "errorAdd"
  const [error, setError] = useState("");

  const { userId } = useAuth();

  // --- fetch profile once ---
  const fetchUser = useCallback(async () => {
    setStatus("loading");
    console.log("RENDER");
    try {
      const { data } = await axios.get(
        `${serverUrl}/users/id/${friendId}`,
        { withCredentials: true }
      );
      if (data.success) {
        setUser(data.user);
        setStatus("ready");
      } else {
        throw new Error(data.message || "Failed to load user");
      }
    } catch (e) {
      console.error("Error loading user:", e);
      setError(e.message || "Error fetching user");
      setStatus("errorLoad");
    }
  }, [friendId]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // --- handle Add Friend click ---
  const addFriend = async () => {
    setStatus("adding");
    try {

      const { data } = await axios.post(
        `${serverUrl}/friends/add`,
        { user1: userId, user2: friendId },
        { withCredentials: true }
      );
      if (data.success) {
        setStatus("added");
      } else {
        throw new Error(data.message || "Failed to add friend");
      }
    } catch (e) {
      console.error("Error adding friend:", e);
      setError(e.message || "Error adding friend");
      setStatus("errorAdd");
    }
  };

  return (
    <div
      className="
      flex flex-col items-start
      w-fit max-w-xs
      border-2 rounded-xl
      p-4 gap-4
      bg-white dark:bg-gray-800
      border-neutral-300 dark:border-neutral-600
    "
    >
      {status === "loading" && (
        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <FaSpinner className="animate-spin" /> Loading profile…
        </div>
      )}

      {status === "errorLoad" && (
        <div className="text-sm text-red-500">{error}</div>
      )}

      {status === "ready" && (
        <>
          <div className="flex items-center gap-4">
            <img
              src={user.profile_photo_url || defaultImageUrl}
              alt="Avatar"
              className="
              w-20 h-20
              object-cover rounded-full
              border-2 border-neutral-300 dark:border-neutral-600
            "
            />
            <div className="flex flex-col">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {user.username}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {user.affiliation}
              </p>
            </div>
          </div>

          {(status === "errorAdd") && (
            <div className="text-sm text-red-500">{error}</div>
          )}

          <button
            onClick={addFriend}
            disabled={status === "adding" || status === "added"}
            className={`
            btn w-full justify-center
            ${status === "added"
                ? "bg-green-200 dark:bg-green-700 text-green-800 dark:text-green-200 cursor-default"
                : "btn-primary"}
          `}
          >
            {status === "adding" ? (
              <FaSpinner className="animate-spin" />
            ) : status === "added" ? (
              "Friend Added!"
            ) : (
              "Add Friend"
            )}
          </button>
        </>
      )}
    </div>
  );
};

export default AddFriendCard;
