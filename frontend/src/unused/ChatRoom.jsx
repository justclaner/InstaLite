// import { useState, useEffect, createContext } from "react";
// import NavigationHud from "./NavigationHud.jsx";
// import ChatFriendList from "./ChatFriendList.jsx";
// import ChatInviteList from "./ChatInviteList.jsx";
// import ChatRoomInvite from "./ChatRoomInvite.jsx";
// import ChatBox from "./ChatBox.jsx";
// import GroupChatBox from "../components/chat/GroupChatBox.jsx";
// import MakeGroupChat from "./MakeGroupChat.jsx";
// import axios from "axios";
// import { serverUrl, getUserId } from "../../config.js";
// import { socket } from "../../config.js";
// import { useBeforeUnload } from "react-router-dom";

// export const ChatContext = createContext(null);

// const ChatRoom = () => {
//   //for initial test data
//   const [chatInvites, setChatInvites] = useState([
//     // <ChatRoomInvite
//     //   senderId={21}
//     //   recipientId={23}
//     //   key={"invite-test0"}
//     //   id={"invite-test0"}
//     //   session_id={null}
//     // />,
//   ]);

//   const [chatSessions, setChatSessions] = useState([]);

//   //the id of new invites and sessions are always set to this number for easy access
//   //in the corresponding array of React components above
//   const [chatInviteCount, setChatInviteCount] = useState(0);
//   const [chatSessionCount, setChatSessionCount] = useState(0);

//   const [isMakingGroupChat, setIsMakingGroupChat] = useState(false);

//   const [userId, setUserId] = useState(-1);

//   //tell socket.io server that this user is online
//   useEffect(() => {
//     const getUserData = async () => {
//       try {
//         let userId = await getUserId();
//         setUserId(userId);
//       } catch (e) {
//         console.log(e);
//       }
//     };
//     getUserData();
//     return async () => {
//       let id = await getUserId();
//       if (id != -1) {
//         console.log("updating user activity to false");
//         updateActivity(false);
//       }
//     };
//   }, []);

//   useEffect(() => {
//     if (userId != -1) {
//       updateActivity(true);
//       //window.addEventListener('onbeforeunload', updateActivity(false));
//     }
//   }, [userId]);

//   // useBeforeUnload((e) => {
//   //   console.log("before unloading!");
//   //   updateActivity(false);
//   // });

//   //handle socket updates with invites and who is online
//   useEffect(() => {
//     updateChatSessions(false);
//   }, [socket]);

//   const updateChatSessions = async () => {
//     try {
//       // const response = await axios.get(`${serverUrl}/users/clientId`, {
//       //   withCredentials: true,
//       //   credentials: 'include'
//       // });
//       // if (!response.data.success) {
//       //   return;
//       // }

//       // const userId = response.data.user_id;
//       const userId = await getUserId();
//       if (!Number.isInteger(userId)) {
//         return;
//       }

//       socket.on("chat:inviteResponse", (data) => {
//         if (
//           (data.accepted && data.senderId == userId) ||
//           data.recipientId == userId
//         ) {
//           for (let i = 0; i < chatSessions.count; i++) {
//             if (chatSessions[i].props.session_id == data.session_id) {
//               return;
//             }
//           }

//           setChatSessions([
//             ...chatSessions,
//             <ChatBox
//               userIds={[data.senderId, data.recipientId]}
//               key={`chat-${chatSessionCount}`}
//               id={`chat-${chatSessionCount}`}
//               session_id={data.session_id}
//             />,
//           ]);
//           setChatSessionCount(chatSessionCount + 1);
//         }
//       });

//       socket.on("groupchat:created", (data) => {
//         setChatSessions([
//           ...chatSessions,
//           <GroupChatBox
//             userIds={data.userIds}
//             key={`chat-${chatSessionCount}`}
//             id={`chat-${chatSessionCount}`}
//             session_id={data.session_id}
//           />,
//         ]);
//         setChatSessionCount(chatSessionCount + 1);
//       });

//       //being added to a group
//       socket.on("groupchat:joined", async (data) => {
//         try {
//           const response = await axios.get(
//             `${serverUrl}/chat/users/${data.session_id}`
//           );
//           if (!response.data.success) {
//             return;
//           }
//           const userIds = response.data.users;
//           setChatSessions([
//             ...chatSessions,
//             <GroupChatBox
//               userIds={userIds}
//               key={`chat-${chatSessionCount}`}
//               id={`chat-${chatSessionCount}`}
//               session_id={data.session_id}
//             />,
//           ]);
//           setChatSessionCount(chatSessionCount + 1);
//         } catch (e) {
//           console.log(e);
//         }
//       });

//       //socket for group chat sessions
//     } catch (e) {
//       console.log(e);
//     }
//   };

//   const updateActivity = async (active) => {
//     socket.emit("chat:activity", {
//       userId: await getUserId(),
//       active: active,
//     });
//   };

//   return (
//     <ChatContext.Provider
//       value={{
//         chatInvites,
//         setChatInvites,
//         chatSessions,
//         setChatSessions,
//         chatSessionCount,
//         setChatSessionCount,
//         chatInviteCount,
//         setChatInviteCount,
//       }}
//     >
//       {/* the above passes variables into deeply nested components */}
//       <div className="">
//         <div className="mb-[60px]">
//           <NavigationHud />
//         </div>
//         <div className="fixed left-0 top-[52px] sm:top-[60px] w-[175px] sm:w-[300px] flex flex-col -z-20">
//           <ChatFriendList />
//           <ChatInviteList />
//           {/* Button to make a group chat */}
//           <button
//             className="text-xl px-2 py-1 border-2 rounded-xl bg-white 
//           hover:bg-neutral-300 active:bg-neutral-200 duration-75 mt-4 mx-2"
//             onClick={() => {
//               setIsMakingGroupChat(true);
//             }}
//           >
//             Make Group Chat
//           </button>
//         </div>
//         <div className="absolute left-[175px] sm:left-[300px] top-[52px] sm:top-[60px] -z-10">
//           <div className="flex flex-row flex-wrap justify-between overflow-y-auto overscroll-none">
//             {/* <ChatBox 
//                 userIds={[55, 56]}
//                 key={`chat-test`}
//                 id={`chat-test`}
//                 session_id={42}
//             /> */}
//             {chatSessions}
//           </div>
//         </div>
//         {/* Interface to make group chat*/}

//         {isMakingGroupChat && (
//           <MakeGroupChat setIsMakingGroupChat={setIsMakingGroupChat} />
//         )}
//       </div>
//     </ChatContext.Provider>
//   );
// };

// export default ChatRoom;
