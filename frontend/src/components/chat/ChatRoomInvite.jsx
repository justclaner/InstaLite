import { useState, useEffect, useContext } from "react";
import axios from "axios";
import { socket, serverUrl } from "../../../config.js";
import Avatar from "../ui/Avatar.jsx";
import { ChatContext } from "./ChatContext.jsx";

//userId is the id of the person sending the invite, id is the key of this react element (see ChatRoom.jsx)
const ChatRoomInvite = ({ senderId, session_id }) => {
  const { currentUserId, setChatInvites } = useContext(ChatContext);
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Fetch inviter’s profile
  useEffect(() => {
    let mounted = true;
    const loadInviter = async () => {
      try {
        const { data } = await axios.get(`${serverUrl}/users/id/${senderId}`);
        if (mounted && data.success) {
          setUsername(data.user.username);
          setAvatarUrl(data.user.profile_photo_url);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadInviter();
    return () => {
      mounted = false;
    };
  }, [senderId]);

  // Remove from invite list
  const removeInvite = () => {
    setChatInvites((prev) =>
      prev.filter((inv) => inv.session_id !== session_id)
    );
  };

  // Accept and notify server
  const acceptInvite = async () => {
    console.log("Accepting the invite...");
    try {
      const body = {
        userId1: currentUserId,
        userId2: senderId
      }
      console.log("body: " + body);
      console.log(currentUserId, senderId);
      const previousSessionResponse = await axios.post(`${serverUrl}/chat/previous`, {
        userId1: currentUserId,
        userId2: senderId,
      });
      console.log(previousSessionResponse);
        let oldSession = previousSessionResponse.data.session;
        console.log(oldSession?.session_id);
      socket.emit("chat:inviteResponse", {
        senderId: senderId,
        recipientId: currentUserId,
        accepted: true,
        session_id: oldSession?.session_id
      });
      removeInvite();
    } catch (err) {
      console.error(err)
    }
  };

  return (
    <div className="flex flex-col w-full px-2 py-2 hover:bg-neutral-200">
      <div className="flex items-center gap-2">
        <Avatar src={avatarUrl} size={35} />
        <span className="text-lg font-medium">
          {username} wants to chat!
        </span>
      </div>
      <div className="flex gap-2 mt-2">
        <button
          onClick={removeInvite}
          className="px-2 py-1 border-2 rounded-xl bg-red-500 hover:bg-red-300"
        >
          Decline
        </button>
        <button
          onClick={acceptInvite}
          className="px-2 py-1 border-2 rounded-xl bg-green-400 hover:bg-green-200"
        >
          Accept
        </button>
      </div>
    </div>
  );
};

export default ChatRoomInvite;
