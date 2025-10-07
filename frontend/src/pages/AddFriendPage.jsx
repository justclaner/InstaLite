import { useState, useEffect, useCallback } from "react";
import NavigationHud from "../components/ui/NavigationHud";
import AddFriendCard from "../components/AddFriendCard";
import { serverUrl } from "../../config";
import axios from "axios";
import { debounce } from 'lodash';
import { useAuth } from '../context/AuthContext';


const AddFriendPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [userIds, setUserIds] = useState([]);
  const { userId } = useAuth();

  // debounce helper so we only fire 1 request per 300ms of inactivity
  const debouncedSearch = useCallback(
    debounce(async (term, signal) => {
      try {
        if (signal.aborted) return;

        const { data } = await axios.get(
          `${serverUrl}/friends/nonFriends/${userId}`,
          { signal }
        );
        if (!data.success) return;

        // filter in‐memory for the current term
        const filtered = data.nonFriends
          .filter((u) =>
            u.username.toLowerCase().includes(term.toLowerCase())
          )
          .map((u) => u.user_id)
          .filter((id) => id != userId);

        setUserIds(filtered);

        if (!signal.aborted) {
          setUserIds(filtered);
        }
      } catch (e) {
        if (axios.isCancel(e)) return;
        console.error("Search error:", e);
        setUserIds([]);
      }
    }, 300),
    []
  );

  useEffect(() => {
    // create an AbortController for this search
    const controller = new AbortController();

    // launch the debounced search
    debouncedSearch(searchTerm, controller.signal);

    // cancel any in‐flight requests when searchTerm changes
    return () => controller.abort();
  }, [searchTerm, debouncedSearch]);

  return (
    <div className="bg-gray-50 dark:bg-gray-800 min-h-screen text-gray-900 dark:text-gray-100">
      <div className="mb-[60px]">
        <NavigationHud />
      </div>
      <div className="flex flex-col items-center gap-4 px-4">
        <h1 className="text-[48px] text-center">Add a Friend</h1>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search for user..."
          className="
          w-[90%] px-2 py-1 border-2 border-gray-300 rounded-md
          bg-white dark:bg-gray-700
          text-gray-900 dark:text-gray-100
          focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="w-full flex flex-wrap justify-center gap-2">
          {userIds.map((id) => {
            return (
              <AddFriendCard friendId={id} key={id} />
            )
          })}
        </div>
      </div>
    </div>
  );
};

export default AddFriendPage;
