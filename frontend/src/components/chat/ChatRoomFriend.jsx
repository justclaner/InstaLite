import { useState, useEffect, useContext } from "react";
import { FaCircle } from "react-icons/fa";
import axios from "axios";
import { serverUrl, socket } from "../../../config";
import Avatar from "../ui/Avatar.jsx";
import { ChatContext } from "./ChatContext.jsx";

// import { FaRegComments } from "react-icons/fa6";

const ChatRoomFriend = ({ userId, online }) => {
  const { currentUserId, chatSessions } = useContext(ChatContext);
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [invited, setInvited] = useState(false);

  // are we already in a private chat with this friend?
  const accepted = chatSessions.some(
    (s) =>
      s.type === "private" &&
      s.userIds.includes(currentUserId) &&
      s.userIds.includes(userId)
  );

  // fetch friend’s profile once
  useEffect(() => {
    let mounted = true;

    const getData = async () => {
      try {
        const { data } = await axios.get(`${serverUrl}/users/id/${userId}`, {
          withCredentials: true
        });
        if (mounted && data.success) {
          setUsername(data.user.username);
          setAvatarUrl(data.user.profile_photo_url);
        }
      } catch (err) {
        console.error(err);
      }
    }
    getData();

    return () => {
      mounted = false;
    };
  }, [userId]);

  // if they accept later, clear “invited” flag
  useEffect(() => {
    if (accepted) setInvited(false);
  }, [accepted]);

  // listen for invite responses to auto-clear on acceptance
  useEffect(() => {
    const onResponse = ({ senderId, recipientId, accepted: resp }) => {
      if (
        resp &&
        ((senderId === currentUserId && recipientId === userId) ||
          (senderId === userId && recipientId === currentUserId))
      ) {
        setInvited(false);
      }
    };
    socket.on("chat:inviteResponse", onResponse);
    socket.on("chat:leaveSession", (data) => {
      if (data.userId == userId && data.type == "private") {
        setInvited(false);
      }
    })
    return () => {
      socket.off("chat:inviteResponse", onResponse);
    };
  }, [currentUserId, userId]);

  const handleInvite = async (action) => {
    if (currentUserId < 0) return;
    try {
      // find or null existing session
      const { data: prev } = await axios.post(
        `${serverUrl}/chat/previous`,
        { userId1: currentUserId, userId2: userId }
      );
      if (!prev.success) return;
      console.log(currentUserId, userId);
      console.log(prev);
      const session_id = prev.session?.session_id ?? null;

      socket.emit("chat:invite", {
        senderId: currentUserId,
        recipientId: userId,
        session_id,
        action,
      });
      setInvited(action === "Invite");
    } catch (e) {
      console.error("Invite error:", e);
    }
  };

  return (
    <div className="flex flex-col w-full p-2 gap-2 hover:bg-neutral-200">
      <div className="flex items-center gap-2">
        <Avatar src={avatarUrl} size={35} />
        <span className="text-lg font-medium break-all">{username}</span>
        <FaCircle
          className={`ml-auto text-xl ${online ? "text-green-500" : "text-gray-400"
            }`}
        />
      </div>

      {online && (
        <div className="flex gap-2">
          {!accepted && invited && (
            <button
              onClick={() => handleInvite("Cancel")}
              className="px-2 py-1 border-2 rounded-xl bg-red-500 hover:bg-red-300"
            >
              Cancel
            </button>
          )}
          {!accepted && !invited && (
            <button
              onClick={() => handleInvite("Invite")}
              className="px-2 py-1 border-2 rounded-xl bg-green-400 hover:bg-green-200"
            >
              Invite
            </button>
          )}
          {accepted && (
            <button
              disabled
              className="px-2 py-1 border-2 rounded-xl bg-blue-200 text-gray-600"
            >
              In Chat
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatRoomFriend;
