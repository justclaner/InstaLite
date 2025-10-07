// import { useState, useEffect, useContext } from "react";
// import ChatRoomInvite from "./ChatRoomInvite";
// import { ChatContext } from "../unused/ChatRoom.jsx";
// import axios from "axios";
// import { useSocket } from "../SocketUse";
// import { serverUrl, socket, getUserId } from "../../config.js";
// import { io } from "socket.io-client";

// //userId is id of current user logged in
// const ChatInviteList = () => {
//   const { chatInvites, setChatInvites } = useContext(ChatContext);

//   useEffect(() => {
//     const updateInvites = async () => {
//       try {
//         // const response = await axios.get(`${serverUrl}/users/clientId`, {
//         //   withCredentials: true,
//         // });
//         // if (!response.data.success) {
//         //   return;
//         // }

//         // const myId = response.data.user_id;
//         const myId = await getUserId();
//         if (!Number.isInteger(myId)) {
//           return;
//         }
//         // const myId = response.data.user_id;

//         socket.on("chat:invite", (data) => {
//           console.log(data);
//           if (data.recipientId == myId) {
//             if (data.action == "Invite") {
//               console.log("received invite");
//               setChatInvites([
//                 ...chatInvites,
//                 <ChatRoomInvite
//                   senderId={data.senderId}
//                   recipientId={data.recipientId}
//                   key={`invite-${data.senderId}-${data.recipientId}`}
//                   id={`invite-${data.senderId}-${data.recipientId}`}
//                   session_id={data.session_id}
//                 />,
//               ]);
//             } else {
//               //Cancel
//               console.log("received canceled invite");
//               setChatInvites(
//                 chatInvites.filter(
//                   (invite) => invite.session_id != data.session_id
//                 )
//               );
//             }
//           }
//         });
//       } catch (e) {
//         console.log(e);
//       }
//     };
//     updateInvites();
//   }, [socket]);

//   return (
//     <div className="border-2 border-t-0 h-[300px] py-1 flex flex-col overflow-y-auto">
//       <h1 className="text-lg sm:text-3xl select-none px-2">Chat Invites</h1>

//       {/* Array of ChatRoomInvite elements */}
//       {chatInvites}
//     </div>
//   );
// };

// export default ChatInviteList;
