// import { useState, useEffect, useContext, useRef } from "react";
// import { IoAddOutline } from "react-icons/io5";
// import { RxCross1 } from "react-icons/rx";
// import ChatMessage from "./ChatMessage.jsx";
// import AddMemberPopup from "../AddMemberPopup.jsx";
// import { ChatContext } from "./ChatRoom.jsx";
// import axios from "axios";
// import { serverUrl, socket, getUserId } from "../../../config.js";

// const GroupChatBox = ({ type, userIds, id, session_id }) => {
//   const [isAddingUsers, setIsAddingUsers] = useState(false);

//   const [usernames, setUsernames] = useState([]);
//   const [message, setMessage] = useState("");
//   const [messages, setMessages] = useState([]);

//   const [currUserId, setCurrUserId] = useState(-1);

//   const { chatSessions, setChatSessions } = useContext(ChatContext);

//   useEffect(() => {
//     console.log("USERNAMES");
//     console.log(usernames);
//   }, [usernames]);

//   useEffect(() => {
//     getUsernames();
//     console.log("setIsAddingUsers:");
//     console.log(setIsAddingUsers);
//     const getUserData = async () => {
//       try {
//         // const response = await axios.get(`${serverUrl}/users/clientId`, {
//         //   withCredentials: true,
//         // });
//         // if (response.data.success && response.data.user_id) {
//         //   setCurrUserId(response.data.user_id);
//         // } else {
//         // }
//         const userId = await getUserId();
//         if (!Number.isInteger(userId)) {
//           return;
//         }
//         setCurrUserId(userId);
//       } catch (e) {
//         console.log(e);
//       }
//     };
//     getUserData();
//   }, []);

//   useEffect(() => {
//     if (!socket || !session_id) {
//       return;
//     }

//     socket.on("chat:message", (data) => {
//       console.log(data);
//       if (data.session_id == session_id) {
//         console.log("received message");
//         getMessages();
//       }
//     });

//     socket.on("groupchat:joined", (data) => {
//       console.log("someone joined");
//       if (data.session_id == session_id) {
//         setUsernames((usernames) => [...usernames, data.username]);
//       }
//     });

//     socket.on("groupchat:left", (data) => {
//       console.log("someone left");
//       console.log(data);
//       console.log(data.username);
//       if (data.session_id == session_id) {
//         setUsernames((usernames) =>
//           usernames.filter((username) => username != data.username)
//         );
//       }
//     });
//   }, [socket]);

//   const getUsernames = async () => {
//     try {
//       const usernamesArr = [];
//       for (let i = 0; i < userIds.length; i++) {
//         const response = await axios.get(`${serverUrl}/users/id/${userIds[i]}`);
//         //console.log(response);
//         if (response.data.success) {
//           usernamesArr.push(response.data.user.username);
//         }
//       }
//       setUsernames(usernamesArr);
//     } catch (e) {
//       console.log(e);
//     }
//   };

//   const getMessages = async () => {
//     try {
//       const response = await axios.get(
//         `${serverUrl}/chat/session/${session_id}`
//       );
//       console.log(response);
//       if (response.data.success) {
//         console.log(response.data.messages);
//         let parsedMessageArr = [];
//         response.data.messages.map((message) =>
//           parsedMessageArr.push({
//             session_id: parseFloat(message.session_id),
//             user_id: parseFloat(message.user_id),
//             messageText: message.message_text,
//           })
//         );
//         setMessages(parsedMessageArr);
//       } else {
//         console.log("no session exists for this session_id");
//       }
//     } catch (e) {
//       console.log(e);
//     }
//   };

//   useEffect(() => {
//     getMessages();
//   }, [session_id]);

//   const sendMessage = () => {
//     if (!message.trim()) return;
//     console.log(`sending message from user with id ${currUserId}`);
//     socket.emit("chat:message", {
//       session_id: session_id,
//       user_id: currUserId,
//       messageText: message,
//     });

//     setMessage("");
//   };

//   useEffect(() => {
//     console.log("MESSAGES");
//     console.log(messages);
//   }, [messages]);

//   return (
//     <div className="min-w-[300px] w-full border-2 h-fit">
//       {/* Top Bar */}
//       <div className="flex flex-row gap-2 border-b-2 items-center pr-2">
//         {/* Users in the Chat */}
//         <h1 className="text-md sm:text-xl">Chat with {usernames.join(", ")}</h1>
//         {/* Add a user */}
//         <div
//           className="text-3xl ml-auto text-green-400 hover:opacity-60 active:opacity-80"
//           onClick={() => {
//             setIsAddingUsers(true);
//           }}
//         >
//           <IoAddOutline />
//         </div>
//         {/* Leave the chat */}
//         <div
//           className="text-xl text-red-500 hover:opacity-60 active:opacity-80"
//           onClick={async () => {
//             try {
//               const response = await axios.get(`${serverUrl}/users/clientId`, {
//                 withCredentials: true,
//               });
//               if (!response.data.success) {
//                 return;
//               }

//               const userId = response.data.user_id;
//               console.log(userId);
//               socket.emit("groupchat:leave", {
//                 session_id: session_id,
//                 userId: userId,
//               });

//               setChatSessions(
//                 chatSessions.filter(
//                   (chatSession) => chatSession.props.id !== id
//                 )
//               );
//             } catch (e) {
//               console.log(e);
//             }
//           }}
//         >
//           <RxCross1 />
//         </div>
//       </div>
//       {/* Messages (store as an array later) */}
//       <div className="flex flex-col h-[432px] overflow-y-auto pb-[25px]">
//         {messages.length > 0 &&
//           messages.map((msg, index) => (
//             <ChatMessage
//               key={`message-${index}`}
//               userId={msg.user_id}
//               message={msg.messageText}
//             />
//           ))}
//       </div>
//       {/* Message Textbox */}
//       <div className="w-full">
//         <textarea
//           rows={4}
//           className="border-y-2 resize-none w-full outline-0 px-2 py-1"
//           placeholder="Send a message..."
//           value={message}
//           onChange={(e) => {
//             setMessage(e.target.value);
//           }}
//         ></textarea>
//         <button
//           className="text-right w-full px-2 text-blue-600 font-bold hover:opacity-60 active:opacity-80"
//           onClick={() => {
//             sendMessage();
//           }}
//         >
//           Send
//         </button>
//       </div>

//       {isAddingUsers && (
//         <div className="z-50">
//           <AddMemberPopup setIsAddingUsers={setIsAddingUsers} id={session_id} />
//         </div>
//       )}
//     </div>
//   );
// };

// export default GroupChatBox;
