// import { useState, useEffect, useContext } from "react";
// import { ChatContext } from "../unused/ChatRoom.jsx";
// import ChatBox from "./ChatBox.jsx";
// import axios from "axios";
// import { serverUrl, socket } from "../../config.js";
// import { io } from "socket.io-client";

// //userId is the id of the person sending the invite, id is the key of this react element (see ChatRoom.jsx)
// const ChatRoomInvite = ({ senderId, recipientId, id, session_id }) => {
//   const [username, setUsername] = useState("");
//   const { chatInvites, setChatInvites } = useContext(ChatContext);

//   //the id of the current user who is logged in

//   useEffect(() => {
//     socket.on("chat:inviteResponse", (data) => {
//       if (data.accepted) {
//         //person A and B sends invites to each other, if person B accepts the invite sent by A,
//         //then the invite received by A from B must also be deleted
//         if (data.senderId == recipientId) {
//           deleteInvite();
//         }
//       }
//     });
//   }, [socket]);

//   useEffect(() => {
//     const getUserData = async () => {
//       try {
//         // const response = await axios.get(`${serverUrl}/users/clientId`, {
//         //   withCredentials: true,
//         // });
//         const friendResponse = await axios.get(
//           `${serverUrl}/users/id/${senderId}`
//         );

//         if (friendResponse.data.success) {
//           setUsername(friendResponse.data.user.username);
//         }
//       } catch (e) {
//         console.log(e);
//       }
//     };
//     getUserData();
//   }, []);

//   const deleteInvite = () => {
//     setChatInvites(
//       chatInvites.filter((chatInvite) => chatInvite.props.id != id)
//     );
//   };

//   const acceptInvite = async () => {
//     console.log("accepting the invite...");
//     try {
//       socket.emit("chat:inviteResponse", {
//         senderId: senderId,
//         recipientId: recipientId,
//         accepted: true,
//         session_id: session_id,
//       });
//       deleteInvite();
//     } catch (e) {
//       console.log(e);
//     }
//   };

//   return (
//     <div className="w-full px-2 hover:bg-neutral-200 py-2">
//       {/* Username of person sending chat invite */}
//       <h1 className="text-xl">{username} wants to chat!</h1>
//       <div className="flex flex-row gap-2">
//         {/* Decline Button */}
//         <button
//           className="border-2 px-2 py-1 rounded-xl bg-red-500 hover:bg-red-300 active:bg-red-400"
//           onClick={() => {
//             deleteInvite();
//           }}
//         >
//           Decline
//         </button>

//         {/* Accept Button */}
//         <button
//           className="border-2 px-2 py-1 rounded-xl bg-green-400 hover:bg-green-200 active:bg-green-300"
//           onClick={() => {
//             acceptInvite();
//           }}
//         >
//           Accept
//         </button>
//       </div>
//     </div>
//   );
// };

// export default ChatRoomInvite;
