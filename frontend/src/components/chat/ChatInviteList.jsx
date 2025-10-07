import { useEffect, useContext } from "react";
import { socket } from "../../../config.js";
import { ChatContext } from "./ChatContext.jsx";
import ChatRoomInvite from "./ChatRoomInvite";

//userId is id of current user logged in
const ChatInviteList = () => {
  const { currentUserId, chatInvites, setChatInvites } = useContext(ChatContext);


  // Listen for new invites & cancellations
  useEffect(() => {
    if (currentUserId == null) return;

    const onInvite = (data) => {
      if (data.recipientId !== currentUserId) return;

      setChatInvites((prev) => {
        if (data.action === "Invite") {
          console.log("Received invite.");
          if (prev.some((invite) => invite.session_id === data.session_id)) return prev;
          return [...prev, data];
        } else {
          //Cancel
          console.log("Received invite cancel.");
          return prev.filter((i) => i.session_id !== data.session_id);
        }
      });
    };
    
    socket.on("chat:invite", onInvite);
    return () => socket.off("chat:invite", onInvite);
  }, [currentUserId, setChatInvites]);

    // When an invite is accepted, remove it for everyone
    useEffect(() => {
      const onInviteResponse = ({ accepted, session_id }) => {
        if (!accepted) return;
        setChatInvites((prev) =>
          // drop any invite for that session, whether you were sender or recipient
          prev.filter((i) => i.session_id !== session_id)
        );
      };
  
      socket.on("chat:inviteResponse", onInviteResponse);
      return () => {
        socket.off("chat:inviteResponse", onInviteResponse);
      };
    }, [setChatInvites]);

  return (
    <div className="flex flex-col overflow-y-auto h-[300px] py-1 border-2">
      <h2 className="px-2 text-lg font-semibold">Chat Invites</h2>
      {chatInvites.length === 0 ? (
        <p className="px-2 text-sm text-gray-500">No invites</p>
      ) : (
        chatInvites.map(({ senderId, session_id }) => (
          <ChatRoomInvite
            key={session_id}
            senderId={senderId}
            session_id={session_id}
          />
        ))
      )}
    </div>
  );
};

export default ChatInviteList;
