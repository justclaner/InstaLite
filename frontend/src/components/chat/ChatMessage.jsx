import { useState, useEffect } from "react";
import axios from "axios";
import { serverUrl, defaultImageUrl } from "../../../config";
import Avatar from "../ui/Avatar.jsx";

//userId is id of user that sent the message
const ChatMessage = ({ userId, message }) => {
  const [user, setUser] = useState(
    { username: "username", avatar: defaultImageUrl });

  useEffect(() => {
    let mounted = true;
    const loadUser = async () => {
      try {
        const { data } = await axios.get(
          `${serverUrl}/users/id/${userId}`
        );
        if (mounted && data.success) {
          setUser({
            username: data.user.username,
            avatar: data.user.profile_photo_url,
          });
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
      }
    };

    loadUser();
    return () => {
      mounted = false;
    };

  }, [userId])

  return (
    <li className="flex flex-col border-b border-gray-300 dark:border-gray-700">
    <div className="flex items-center gap-2 p-2">
      <Avatar src={user.avatar} size={35} />
      <span className="text-lg font-bold cursor-pointer">{user.username}</span>
    </div>
    <p className="px-2 text-base">{message}</p>
  </li>
);
};

export default ChatMessage;
