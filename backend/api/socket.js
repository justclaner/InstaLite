import {
    createChatSession,
    sendMessage,
    getMessagesForSession,
    // getUserinfo,
    isUserInChat,
    removeUserFromChatSession,
    addUserToChatSession,
    getPreviousSession,
    getUsersInSession
} from "./models/queries/chat.js";

import {
    getUserById,
    getUserByUsername
} from "./models/queries/users.js";

import { get_db_connection } from "./models/rdbms.js";
import { io } from "./index.js";

//const db = get_db_connection();

const usersockets = {};
const users = new Set();

export const socketOperations = (socket) => {
    console.log(`${socket.id} connected`);
    // socket.on("register", (user_id) => {
    //     usersockets[user_id] = socket.id;
    // });

    socket.on("chat:activity", ({ userId, active }) => {
        console.log(`User with id ${userId} changed activity to ${active}!`);
        if (active == true) {
            users.add(userId);
        } else {
            users.delete(userId);
        }
        console.log(users.size);
        io.emit("chat:online", ({
            online: Array.from(users)
        }));
    })

    socket.on("chat:joinSession", ({ session_id }) => {
        console.log(`joinedSession at session_id ${session_id}`)
        socket.join(String(session_id));
    });

    socket.on("chat:message", async ({ session_id, user_id, messageText }) => {
        const db = get_db_connection();
        console.log(`user with id ${user_id} sent a message at chat with session_id ${session_id}`);
        try {
            await db.connect();
            await sendMessage(session_id, user_id, messageText);
            io.emit("chat:message", {
                session_id,
                user_id,
                messageText,
            });
            await db.close();
        } catch (e) {
            console.error("Failed to send message", e);
        }
    });

    //action can be "Invite" or "Cancel"
    socket.on("chat:invite", async ({ senderId, recipientId, session_id, action }) => {
        console.log(senderId, recipientId, session_id, action);
        socket.broadcast.emit("chat:invite", {
            senderId: senderId,
            recipientId: recipientId,
            session_id: session_id,
            action: action
        });
    });

    socket.on("chat:inviteResponse", async ({ senderId, recipientId, accepted, session_id }) => {
        const db = get_db_connection();
        //console.log(senderId, recipientId);
        console.log(senderId, recipientId, accepted, session_id);
        if (accepted) {
            try {
                await db.connect();
                if (session_id == null) {
                    session_id = await createChatSession(`chat-${senderId}-${recipientId}`, [senderId, recipientId]);
                }

                io.emit("chat:inviteResponse", {
                    senderId: senderId,
                    recipientId: recipientId,
                    accepted: true,
                    session_id: session_id
                });
                await db.close();
            } catch (e) {
                console.log(e);
            }
        }
    });

    socket.on("groupchat:creating", async ({ userIds }) => {
        const db = get_db_connection();
        if (typeof userIds != "object") {
            return;
        }

        try {
            await db.connect();

            const session_id = await createChatSession(`chat-${userIds.join("-")}`, userIds);
            io.emit("groupchat:created", { session_id, userIds });

        } catch (e) {
            console.log(e);
        } finally {
            await db.close();
        }
    });

    socket.on("groupchat:join", async ({ session_id, userId }) => {
        const db = get_db_connection();
        console.log(session_id, userId);
        try {
            await db.connect();

            const usersInChat = await getUsersInSession(session_id);
            console.log("existing users in chat");
            console.log(usersInChat);
            console.log(userId);
            for (let i = 0; i < usersInChat.length; i++) {
                console.log(usersInChat[i].user_id == userId);
                if (usersInChat[i].user_id == userId) {
                    return;
                }
            }

            const result = await addUserToChatSession(session_id, userId);

            const user = await getUserById(userId);
            console.log(user);

            io.emit("groupchat:joined", { session_id: session_id, userId, username: user.username });
            //MUST BE AFTER USER IS ADDED TO CHAT SESSION
            await sendMessage(session_id, userId, "joined the group chat!");
            io.emit("chat:message", {
                session_id,
                user_id: userId,
                messageText: "joined the group chat!"
            });

        } catch (e) {
            console.log(e);
        } finally {
            await db.close();
        }
    });

    socket.on("groupchat:leave", async ({ session_id, userId }) => {
        const db = get_db_connection();
        try {
            await db.connect();

            //MUST BE BEFORE REMOVING USER FROM CHAT SESSION
            await sendMessage(session_id, userId, "left the group chat!");
            io.emit("chat:message", {
                session_id,
                user_id: userId,
                messageText: "left the group chat!"
            });

            await removeUserFromChatSession(session_id, userId);
            console.log(`removed user with id ${userId} from session with id ${session_id}`);
            const user = await getUserById(userId);
            console.log(user);

            io.emit("groupchat:left", { session_id, userId, username: user.username });

        } catch (e) {
            console.log(e);
        } finally {
            await db.close();
        }
    })

    socket.on("chat:leaveSession", async ({ type, session_id, user_id, id }) => {
        const db = get_db_connection();
        try {
            await db.connect();
            const isParticipant = await isUserInChat(session_id, user_id);
            if (!isParticipant) return;
            if (type != "private") {
                await removeUserFromChatSession(session_id, user_id);
            }
            await db.close();
            io.emit("chat:leaveSession", {
                type: type,
                session_id: session_id,
                user_id: user_id,
                id: id
            });
        } catch (e) {
            console.log(e);
        }
    });

    socket.on("chat:addToGroup", async ({ session_id, usernameToAdd }) => {
        const db = get_db_connection();
        try {
            await db.connect();
            await addUserToChatSession(session_id, usernameToAdd);

            const newSocket = usersockets[userIdToAdd];
            // Loading previous message history 
            const messages = await getMessagesForSession(session_id);
            if (newSocket) {
                io.to(newSocket).emit("chat:sessionCreated", { session_id, messages });
            }
            socket.to(String(session_id)).emit("chat:userAdded", { user_id: userIdToAdd, username: usernameToAdd });
            await db.close();
        } catch (err) {
            socket.emit("chat:addError");
        }
    });

    socket.on("disconnect", () => {
        for (const user_id in usersockets) {
            if (usersockets[user_id] == socket.id) {
                delete usersockets[user_id];
            }
        }
    });
}