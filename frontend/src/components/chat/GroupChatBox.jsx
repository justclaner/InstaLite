import { useState, useEffect, useContext, useRef } from "react";
import { IoAddOutline } from "react-icons/io5";
import { RxCross1 } from "react-icons/rx";
import axios from "axios";
import { serverUrl, socket } from "../../../config.js";
import ChatMessage from "./ChatMessage.jsx";
import AddMemberPopup from "../AddMemberPopup.jsx";
import { ChatContext } from "./ChatContext.jsx";

const GroupChatBox = ({ session_id, userIds: initialUserIds = [] }) => {
  const { currentUserId, chatSessions, setChatSessions } =
    useContext(ChatContext);

  const [memberIds, setMemberIds] = useState(initialUserIds);
  const [memberNames, setMemberNames] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [adding, setAdding] = useState(false);
  const endRef = useRef(null);

  // load initial member names in bulk
  useEffect(() => {
    let mounted = true;
    const loadNames = async () => {
      try {
        const names = await Promise.all(
          memberIds.map(async (uid) => {
            try {
              const { data } = await axios.get(`${serverUrl}/users/id/${uid}`);
              return data.success ? data.user.username : null;
            } catch (err) {
              console.error(err);
            }
          })
        );
        if (mounted) setMemberNames(names.filter(Boolean));
      } catch (err) {
        console.error("Error loading member names:", err);
      }
    };
    loadNames();
    return () => {
      mounted = false;
    };
  }, [memberIds]);

  // join the room
  useEffect(() => {
    if (!session_id || currentUserId == null) return;
    socket.emit("chat:joinSession", {
      session_id,
      user_id: currentUserId,
    });
  }, [session_id, currentUserId]);

  // fetch history
  useEffect(() => {
    if (!session_id) return;
    const loadHistory = async () => {
      try {
        const { data } = await axios.get(
          `${serverUrl}/chat/session/${session_id}`
        );
        if (data.success) {
          setMessages(
            data.messages.map((m) => ({
              session_id: +m.session_id,
              user_id: +m.user_id,
              messageText: m.message_text,
            }))
          );
        }
      } catch (e) {
        console.error("Fetch group messages error:", e);
      }
    };
    loadHistory();
  }, [session_id]);

  // real-time messages
  useEffect(() => {
    const onMessage = (msg) => {
      if (msg.session_id === session_id) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    socket.on("chat:message", onMessage);
    return () => {
      socket.off("chat:message", onMessage);
    };
  }, [session_id]);

  // member join/leave
  useEffect(() => {
    const onJoined = ({ session_id: sid, userId, username }) => {
      if (sid !== session_id) return;
      setMemberIds((prev) =>
        prev.includes(userId) ? prev : [...prev, userId]
      );
      setMemberNames((prev) =>
        prev.includes(username) ? prev : [...prev, username]
      );
    };
    const onLeft = ({ session_id: sid, userId }) => {
      if (sid !== session_id) return;
      setMemberIds((prev) => prev.filter((id) => id !== userId));
    };
    socket.on("groupchat:joined", onJoined);
    socket.on("groupchat:left", onLeft);
    return () => {
      socket.off("groupchat:joined", onJoined);
      socket.off("groupchat:left", onLeft);
    };
  }, [session_id]);

  // auto-scroll
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    const payload = {
      session_id,
      user_id: currentUserId,
      messageText: text,
    };
    socket.emit("chat:message", payload);
    setInput("");
  };

  const handleLeave = () => {
    socket.emit("groupchat:leave", {
      session_id,
      userId: currentUserId,
    });
    setChatSessions((prev) => prev.filter((s) => s.session_id !== session_id));
  };

  return (
    <div
      className="
        flex flex-col w-full min-w-[300px]
        border-2 rounded-lg overflow-hidden
        bg-white dark:bg-gray-800
        "
    >
      <header
        className="
          flex items-center p-2
          border-b border-gray-300 dark:border-gray-700"
      >
        <h2 className="text-md font-semibold text-gray-900 dark:text-gray-100">
          Group: {memberNames.join(", ")}
        </h2>

        <button
          onClick={() => setAdding(true)}
          className="ml-auto text-green-400 hover:opacity-60"
        >
          <IoAddOutline className="text-2xl" />
        </button>

        <button
          onClick={handleLeave}
          className="ml-2 text-red-500 hover:opacity-60"
        >
          <RxCross1 className="text-xl" />
        </button>
      </header>

      <ul
        className="
          flex-1 p-2 overflow-y-auto space-y-2
          bg-gray-50 dark:bg-gray-700"
      >
        {messages.map((msg, i) => (
          <ChatMessage
            key={`gc-${session_id}-${i}`}
            userId={msg.user_id}
            message={msg.messageText}
          />
        ))}
        <div ref={endRef} />
      </ul>

      <footer
        className="
          p-2 border-t border-gray-300 dark:border-gray-700"
      >
        <textarea
          rows={2}
          placeholder="Type a message…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="
            w-full px-2 py-1 mb-2
            bg-gray-100 dark:bg-gray-700
            text-gray-900 dark:text-gray-100
            rounded-lg resize-none
            focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleSend}
          className="
            w-full text-right
            text-blue-600 font-bold
            hover:opacity-60 active:opacity-80"
        >
          Send
        </button>
      </footer>

      {adding && (
        <AddMemberPopup setIsAddingUsers={setAdding} sessionId={session_id} />
      )}
    </div>
  );
};

export default GroupChatBox;
