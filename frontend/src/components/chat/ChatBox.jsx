import { useState, useEffect, useContext, useRef } from "react";
import { RxCross1 } from "react-icons/rx";
import ChatMessage from "./ChatMessage.jsx";
import { ChatContext } from "./ChatContext.jsx";
import axios from "axios";
import { serverUrl, socket } from "../../../config.js";

//userIds contains ids of all users in the chat session, id is the key of this react element (see ChatRoom.jsx)
const ChatBox = ({ type, userIds, id, session_id }) => {
  const { currentUserId, chatSessions, setChatSessions } = useContext(ChatContext);
  const [usernames, setUsernames] = useState([]);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const endRef = useRef(null);

  if (!session_id) return null;

  // Initialize: set usernames, fetch current user, join the session
  useEffect(() => {
    console.log("session_id: " + session_id);
    socket.emit("chat:joinSession", { session_id: session_id });

    setUsernames(userIds.map((uid) => `user-${uid}`));

    const initSession = async () => {
      try {
        socket.emit("chat:joinSession", { session_id });
      } catch (err) {
        console.error("Failed to get user or join session:", err);
      }
    };

    initSession();
  }, [session_id, userIds]);

  // Fetch existing messages once per session
  useEffect(() => {
    if (!session_id) return;

    const fetchMessages = async () => {
      try {
        const { data } = await axios.get(
          `${serverUrl}/chat/session/${session_id}`
        );
        if (data.success) {
          setMessages(
            data.messages.map((m) => ({
              session_id:  +m.session_id,
              user_id:     +m.user_id,
              messageText:  m.message_text,
            }))
          );
        } else {
          console.log("No session exists for this session_id");
        }
        console.log("Parsed messages:", messages);
      } catch (err) {
        console.error("Error fetching messages:", err);
      }
    };

    fetchMessages();
  }, [session_id]);

  // Listen for real-time messages, append optimistically
  useEffect(() => {
    const handleNew = (msg) => {
      if (msg.session_id === session_id) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    console.log("Received a new message!");

    socket.on("chat:message", handleNew);
    return () => {
      socket.off("chat:message", handleNew);
    };

  }, [session_id]);

  // Auto-scroll when messages change
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Send a message
  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    console.log(`Sending message from userId ${currentUserId}`);

    const payload = { session_id, user_id: currentUserId, messageText: text };
    socket.emit("chat:message", payload);
    setInput("");
  };

  const handleLeave = () => {
    console.log("emitting leaving chat session");
    socket.emit("chat:leaveSession", { type: type, session_id: session_id, id: id, user_id: currentUserId });
    
    setChatSessions((prev) => {
      console.log(prev);

      return prev.filter((cs) => cs.id !== id)
    });
  };

  return (
      <div className="
        flex flex-col
        w-full min-w-[300px]
        border-2 rounded-lg overflow-hidden
        bg-white dark:bg-gray-800">
        {/* Header */}
        <header
          className="
          flex items-center justify-between
          p-2 border-b border-gray-300 dark:border-gray-700">
          {/* Users in the Chat */}
          <h2
            className="
            text-md font-semibold
            text-gray-900 dark:text-gray-100">
            Chat with {usernames.join(", ")}
          </h2>
          {/* Leave The Chat */}
          <button
            aria-label="Leave chat"
            onClick={handleLeave}
            className="
            text-red-500
            hover:opacity-60 active:opacity-80">
            <RxCross1 className="text-xl" />
          </button>
        </header>

        {/* Message List */}
        <ul
          className="
          flex-1 p-2 overflow-y-auto space-y-2
          bg-gray-50 dark:bg-gray-700
        "
        >
          {messages.map((msg, idx) => (
            <ChatMessage
              key={`message-${idx}`}
              userId={msg.user_id}
              message={msg.messageText}
            />
          ))}
          <div ref={endRef} />
        </ul>

         {/* Input Area */}
      <footer
        className="
          p-2 border-t border-gray-300 dark:border-gray-700
        "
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
            focus:outline-none focus:ring-2 focus:ring-blue-500
          "
        />
        <button
          onClick={handleSend}
          className="
            w-full text-right
            text-blue-600 font-bold
            hover:opacity-60 active:opacity-80
          "
        >
          Send
        </button>
      </footer>

      </div>
  );
};

export default ChatBox;
