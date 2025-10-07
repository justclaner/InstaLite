import { useState, useEffect } from "react";
import axios from "axios";
import { serverUrl, socket } from "../../../config.js";

import NavigationHud from "../ui/NavigationHud.jsx";
import { ChatContext } from "./ChatContext.jsx";
import ChatFriendList from "./ChatFriendList.jsx";
import ChatInviteList from "./ChatInviteList.jsx";
import ChatBox from "./ChatBox.jsx";
import GroupChatBox from "./GroupChatBox.jsx";
import MakeGroupChat from "./MakeGroupChat.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const ChatRoom = () => {
  const [chatInvites, setChatInvites] = useState([]);
  const [chatSessions, setChatSessions] = useState([]);
  const [isMakingGroupChat, setIsMakingGroupChat] = useState(false);
  const [chatSessionCount, setChatSessionCount] = useState(0);
  const { userId } = useAuth();

  // Initialize user activity

  useEffect(() => {
    socket.emit("chat:activity", { userId, active: true });

    return () => {
      socket.emit("chat:activity", { userId, active: false });
    };
  }, []);

  // Handle incoming invites

  useEffect(() => {
    if (userId === null) return;

    const onInvite = (data) => {
      if (data.recipientId === userId) {
        setChatInvites((prev) => {
          if (prev.some((i) => i.session_id === data.session_id)) return prev;
          return [...prev, data];
        });
      }
    };

    socket.on("chat:invite", onInvite);
    return () => {
      socket.off("chat:invite", onInvite);
    };
  }, [userId]);

  // Invite responses → private sessions

  useEffect(() => {
    if (userId === null) return;

    const onInviteResponse = ({
      accepted,
      senderId,
      recipientId,
      session_id,
    }) => {
      if (
        (accepted && senderId === userId) ||
        recipientId === userId
      ) {
        setChatSessions((prev) => {
          if (prev.some((s) => s.session_id === session_id)) return prev;
          return [
            ...prev,
            {
              type: "private",
              session_id,
              userIds: [senderId, recipientId],
              id: chatSessionCount,
            },
          ];
        });
        setChatSessionCount(chatSessionCount + 1);
      }
    };

    socket.on("chat:inviteResponse", onInviteResponse);
    return () => {
      socket.off("chat:inviteResponse", onInviteResponse);
    };
  }, [userId]);

  // Group sessions: created & joined

  useEffect(() => {
    if (userId === null) return;

    const onGroupCreated = ({ session_id, userIds }) => {
      if (!userIds.includes(userId)) {
        return;
      }
      setChatSessions((prev) => {
        if (prev.some((s) => s.session_id === session_id)) return prev;
        return [...prev, { type: "group", session_id, userIds }];
      });
    };

    const onGroupJoined = async ({ session_id, user_id }) => {
      try {
        if (user_id != userId) {
          return;
        }
        const { data } = await axios.get(
          `${serverUrl}/chat/users/${session_id}`
        );
        console.log(data);
        if (data.success) {
          setChatSessions((prev) => [
            ...prev,
            {
              type: "group",
              session_id,
              userIds: data.users,
              id: chatSessionCount,
            },
          ]);
          setChatSessionCount(chatSessionCount + 1);
        }
      } catch (err) {
        console.error("Error loading group users:", err);
      }
    };

    socket.on("groupchat:created", onGroupCreated);
    socket.on("groupchat:joined", onGroupJoined);
    return () => {
      socket.off("groupchat:created", onGroupCreated);
      socket.off("groupchat:joined", onGroupJoined);
    };
  }, [userId]);

  return (
    <ChatContext.Provider
      value={{
        userId,
        chatInvites,
        setChatInvites,
        chatSessions,
        setChatSessions,
      }}
    >
      {/* page shell */}
      <div className="bg-gray-50 dark:bg-gray-800 min-h-screen text-gray-900 dark:text-gray-100 flex">
        {/* <div className="relative flex"> */}

        {/* Sidebar */}
        <aside
          className="hidden sm:flex sm:flex-col
            w-64 pt-[60px] pb-4
            bg-white dark:bg-gray-700
            border-r border-gray-200 dark:border-gray-600
            px-4 space-y-4"
        >
          <ChatFriendList />
          <ChatInviteList />
          <button
            onClick={() => setIsMakingGroupChat(true)}
            className="btn btn-white w-full"
          >
            Make Group Chat
          </button>
        </aside>
        {/* Main chat area */}
        <main className="flex-1 flex flex-col">
          <div className="fixed inset-x-0 top-0 z-10">
            <NavigationHud />
          </div>
          <div className="pt-[60px] px-4 pb-4 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {chatSessions.map(({ type, session_id, userIds, id }) =>
                type === "private" ? (
                  <ChatBox
                    key={session_id}
                    type={type}
                    session_id={session_id}
                    userIds={userIds}
                    id={id}
                  />
                ) : (
                  <GroupChatBox
                    key={session_id}
                    type={type}
                    session_id={session_id}
                    userIds={userIds}
                    id={id}
                  />
                )
              )}
            </div>
          </div>
          {isMakingGroupChat && (
            <MakeGroupChat onClose={() => setIsMakingGroupChat(false)} />
          )}
        </main>
      </div>
    </ChatContext.Provider>
  );
};

export default ChatRoom;
