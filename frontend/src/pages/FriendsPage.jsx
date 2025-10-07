import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import NavigationHud from "../components/ui/NavigationHud.jsx";
import Friend from "../components/Friend.jsx";
import { serverUrl } from "../../config.js";
import axios from "axios";
import { useAuth } from '../context/AuthContext.jsx'

const FriendsPage = () => {
  const [friendUsernames, setFriendUsernames] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { userId } = useAuth();

  useEffect(() => {
    const getData = async () => {
      try {
        const { data: friendData } = await axios.get(
          `${serverUrl}/friends/get/${userId}`
        );
        if (!friendData.success) {
          setError("Friends failed to load!");
          return;
        }

        setFriendUsernames(friendData.friends.map((f) => f.username));

      } catch (e) {
        if (e.response?.status === 403) navigate("/login");
        console.error(e);
      }
    };
    getData();
  }, []);

  const filtered = friendUsernames.filter((u) => u.includes(filter));

  return (
    <div className="
    bg-gray-50 dark:bg-gray-800 min-h-screen 
    text-gray-900 dark:text-gray-100">
      {/* Navigation bar */}
      <div className="mb-[60px]">
        <NavigationHud />
      </div>
      <div className="w-full flex flex-col gap-2 items-center gap-4 px-4">
        <h1 className="text-3xl text-center pt-2">Friends</h1>
        {/* Friend Search */}
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search for a friend..."
          className="
          w-1/4 min-w-[200px] rounded-xl
          px-2 py-1 text-xl border-2 border-gray-300
          bg-white dark:bg-gray-700
          text-gray-900 dark:text-gray-100
          focus:outline-none focus:ring-2 focus:ring-blue-500
          outline-none 
          "

        />
        <div className="
        w-[90%] border-2 border-gray-300 rounded-xl
        flex flex-wrap justify-start
        gap-x-2 gap-y-5 px-2 py-1
        bg-white dark:bg-gray-700">
          {filtered.map((username) => (
            <Friend username={username} key={`friend-${username}`} />
          ))}
        </div>
        {error && (
          <div className="text-red-500 text-xl text-center">{error}</div>
        )}
      </div>
    </div>
  );
};

export default FriendsPage;
