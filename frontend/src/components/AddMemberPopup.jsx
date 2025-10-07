import { useState, useEffect, useContext } from "react";
import { RxCross1 } from "react-icons/rx";
import { ChatContext } from "./chat/ChatContext.jsx";

import { serverUrl, socket } from "../../config.js";
import axios from "axios";

//id here is the chat session id
const AddMemberPopup = ({ setIsAddingUsers, sessionId }) => {
  const { chatSessions, setChatSessions } = useContext(ChatContext);
  const [friendUsername, setFriendUsername] = useState("");
  const [error, setError] = useState(null);

  const handleAddingUser = async () => {
    try {
      const response = await axios.get(
        `${serverUrl}/users/username/${friendUsername}`
      );
      console.log(response);
      if (!response.data.success) {
        setError(`User ${friendUsername} does not exist!`);
        return;
      }

      const userId = response.data.user.user_id;
      console.log("session_id:")
      console.log(sessionId);

      //get current list of users
      const usersResponse = await axios.get(`${serverUrl}/chat/users/${sessionId}`);
      if (!usersResponse.data.success) {
        return;
      }

      const usersInChat = usersResponse.data.users;
      for (let i = 0; i < usersInChat; i++) {
        if (usersInChat[i].username == friendUsername) {
          return;
        }
      }
      console.log(usersInChat);

      socket.emit("groupchat:join", { session_id: sessionId, userId: userId });
      setIsAddingUsers(false);
    } catch (e) {
      setError("Something went wrong.");
      console.log(e);
    }
  };

  return (
    <div>
      {/* Exit Cross */}
      <div
        className="fixed top-[60px] right-0 z-40 text-3xl m-3 font-bold text-neutral-300 hover:opacity-30 active:opacity-60"
        onClick={() => {
          console.log(setIsAddingUsers);
          setIsAddingUsers(false);
        }}
      >
        <RxCross1 />
      </div>
      {/* Black transparent screen over background*/}
      <div
        className="fixed inset-0 bg-black opacity-80"
        onClick={() => {
          setIsAddingUsers(false);
        }}
      ></div>
      {/* Interface for adding a user to the chat*/}
      <div className="fixed left-[30%] top-[25%] right-[30%] h-fit border-2 bg-white p-2 flex flex-col items-center gap-2">
        <h1 className="text-3xl">Add a User to the Chat Session!</h1>
        <input
          type="text"
          placeholder={"username..."}
          className="w-full border-2 outline-0 rounded-sm px-2 py-1"
          onChange={(e) => {
            setFriendUsername(e.target.value);
          }}
        />
        <button
          className="border-2 px-2 py-1"
          onClick={() => {
            handleAddingUser();
          }}
        >
          Add
        </button>
        {error && <h1 className="text-xl text-red-400 text-center">{error}</h1>}
      </div>
    </div>
  );
};

export default AddMemberPopup;
