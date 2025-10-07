import { useState, useEffect, useContext, } from "react";
import axios from "axios";
import { serverUrl, socket } from "../../../config.js";
import { ChatContext } from "./ChatContext.jsx"
import ChatRoomFriend from "./ChatRoomFriend.jsx";

//userId is id of current user logged in
const ChatFriendList = () => {
  const { currentUserId } = useContext(ChatContext);
  const [friends, setFriends] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState(new Set()); //userIds

  // Fetch friend list when user is known
  useEffect(() => {
    if (currentUserId == null) return;
    const fetchFriends = async () => {
      try {
        const { data } = await axios.get(`${serverUrl}/friends/get/${currentUserId}`);
        //console.log(data);
        if (data.success) {
          setFriends(data.friends);
        } else {
          console.error("Failed to load friends:", data.message);
        }
      } catch (err) {
        console.error("Error fetching friends:", err);
      }
    };

    fetchFriends();
  }, [currentUserId]);

  // Track online status
  useEffect(() => {
    const onOnline = ({ online }) => setOnlineUsers(new Set(online));
    socket.on("chat:online", onOnline);
    return () => socket.off("chat:online", onOnline);
  }, []);

  return (
    <div className="flex flex-col overflow-y-auto h-[300px] py-1 border-2">
    <h2 className="px-2 text-lg font-semibold">Friends List</h2>
    {friends.length === 0 ? (
      <p className="px-2 text-sm text-gray-500">No friends yet</p>
    ) : (
      friends.map(({ user_id }) => (
        <ChatRoomFriend
          key={`friend-${user_id}`}
          userId={user_id}
          online={onlineUsers.has(user_id)}
        />
      ))
    )}
  </div>
  );
};

export default ChatFriendList;
