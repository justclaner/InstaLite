import express from "express";
import { get_db_connection } from "../models/rdbms.js";
import {
    createChatSession,
    addUserToChatSession,
    removeUserFromChatSession,
    sendMessage,
    isUserInChat,
    getMessagesForSession,
    getPreviousSession,
    getNextAvailableSessionId,
    getUsersInSession
} from "../models/queries/chat.js";
import { getUserById } from "../models/queries/users.js";
import { isValidString } from "../helper.js";
import { ensureAuth } from "../middlewares/auth.js";


const db = get_db_connection();
const router = express.Router();

//check if user is in a session
router.get("/sessionUsers/:sessionId/:userId", async (req, res) => {
    let { sessionId, userId } = req.params;
    if (!sessionId || !userId) {
        return res.status(400).json({
            success: false,
            message: "sessionId and userId are required parameters!"
        });
    }
    sessionId = parseFloat(sessionId);
    userId = parseFloat(userId);

    if (!Number.isInteger(sessionId) || !Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "sessionId and userId must be integers!"
        });
    }

    try {
        await db.connect();
        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const userInChat = await isUserInChat(sessionId, userId);


        if (!userInChat) {
            return res.status(200).json({
                success: true,
                isUserInChat: userInChat,
                message: `It is possible the chat session with id ${sessionId} does not exist.`
            });
        }
        return res.status(200).json({
            success: true,
            isUserInChat: userInChat
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

//messages for a session
router.get("/session/:sessionId", async (req, res) => {
    let { sessionId } = req.params;
    if (!sessionId) {
        return res.status(400).json({
            success: false,
            message: "sessionId is a required parameter!"
        });
    }
    sessionId = parseFloat(sessionId);

    if (!Number.isInteger(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "sessionId must be an integer!"
        });
    }
    try {
        await db.connect();

        const messages = await getMessagesForSession(sessionId);
        console.log(messages);

        return res.status(200).json({
            success: true,
            messages: messages
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.get("/next", async (req, res) => {
    try {
        await db.connect();

        const sessionId = await getNextAvailableSessionId();


        return res.status(200).json({
            success: true,
            sessionId: sessionId
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.get("/users/:sessionId", async (req, res) => {
    let { sessionId } = req.params;
    sessionId = parseFloat(sessionId);

    if (!Number.isInteger(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "sessionId must be an integer!"
        });
    }

    try {
        await db.connect();

        const userIds = await getUsersInSession(sessionId);
        const usernames = [];
        console.log("current users in session");
        console.log(userIds);
        for (let i = 0; i < userIds.length; i++) {
            let user = await getUserById(userIds[i].user_id);
            console.log("USERNAME OF PERSON ADDED")
            console.log(user);
            usernames.push(user?.username);
        }

        let users = [];

        for (let i = 0; i < userIds.length; i++) {
            users.push({
                user_id: userIds[i],
                username: usernames[i]
            });
        }

        return res.status(200).json({
            success: true,
            users: users
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
})

//gets sessionId of previous chat session between two users
router.post("/previous", async (req, res) => {
    const { userId1, userId2 } = req.body;
    if (!userId1 || !userId2) {
        return res.status(400).json({
            success: false,
            message: "userId1 and userId2 are required fields!"
        });
    }

    if (!Number.isInteger(userId1) || !Number.isInteger(userId2)) {
        return res.status(400).json({
            success: false,
            message: "userId1 and userId2 must be integers!"
        });
    }

    try {
        await db.connect();

        const user1 = await getUserById(userId1);
        const user2 = await getUserById(userId2);
        if (!user1 || !user2) {
            return res.status(400).json({
                success: false,
                message: "one of the users does not exist!"
            });
        }
        console.log(`backend route getting previous session with users ${userId1} and ${userId2}`);

        const session = await getPreviousSession(userId1, userId2);
        console.log("new session:");
        console.log(session);


        if (session.length == 0) {
            return res.status(200).json({
                success: true,
                session: null,
                message: "no session with these two users have existed before!"
            });
        }
        return res.status(200).json({
            success: true,
            session: session
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

//create chat session
router.post("/create", async (req, res) => {
    const { name, userIds } = req.body;
    if (!name || !userIds) {
        return res.status(400).json({
            success: false,
            message: "name and userIds are required fields!"
        });
    }
    if (typeof name != "string") {
        return res.status(400).json({
            success: false,
            message: "name must be a string!"
        });
    }

    if (name.length == 0 || name == "") {
        return res.status(400).json({
            success: false,
            message: "name must be a non-empty string!"
        });
    }

    if (!isValidString(name)) {
        return res.status(400).json({
            success: false,
            message: "name contains some illegal characters!"
        });
    }

    if (typeof userIds != "object") {
        return res.status(400).json({
            success: false,
            message: "userIds must be an array!"
        });
    }

    if (userIds.length < 1) {
        return res.status(400).json({
            success: false,
            message: "There must be at least two users!"
        });
    }

    for (let i = 0; i < userIds.length; i++) {
        let userId = userIds[i];
        if (!Number.isInteger(userId)) {
            return res.status(400).json({
                success: false,
                message: `userIds[${i}] is not an integer (it has to be)!`
            });
        }
    }

    try {
        await db.connect();

        for (let i = 0; i < userIds.length; i++) {
            const user = await getUserById(userIds[i]);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: `user with id userIds[${i}] = ${userIds[i]} does not exist!`
                });
            }
        }

        const chatSessionId = await createChatSession(name, userIds);


        return res.status(200).json({
            success: true,
            message: `Chat session with ${chatSessionId}`,
            session_id: chatSessionId
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

//note, does not check for whether session has been created or not
router.post("/add", async (req, res) => {
    const { sessionId, userId } = req.body;
    if (!sessionId || !userId) {
        return res.status(400).json({
            success: false,
            message: "sessionId and userId are required fields!"
        });
    }

    if (!Number.isInteger(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "sessionId must be an integer!"
        });
    }

    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userId must be an integer!"
        });
    }

    try {
        await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const addRequest = await addUserToChatSession(sessionId, userId);
        if (addRequest.error != null) {
            return res.status(404).json({
                success: false,
                message: `session with id ${sessionId} does not exist!`,
                result: addRequest
            });
        }



        return res.status(200).json({
            success: true,
            message: `user with id ${userId} has been successfully added to session with id ${sessionId}`,
            result: addRequest
        })
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.post("/remove", async (req, res) => {
    const { sessionId, userId } = req.body;
    if (!sessionId || !userId) {
        return res.status(400).json({
            success: false,
            message: "sessionId and userId are required fields!"
        });
    }

    if (!Number.isInteger(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "sessionId must be an integer!"
        });
    }

    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userId must be an integer!"
        });
    }

    try {
        await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const removeRequest = await removeUserFromChatSession(sessionId, userId);



        if (removeRequest.error != null) {
            return res.status(400).json({
                success: false,
                message: "Unknown error occurred. Likely the user was not a participant in the chat session.",
                result: removeRequest
            })
        }

        return res.status(200).json({
            success: true,
            message: `user with id ${userId} has been successfully added to session with id ${sessionId}`,
            result: removeRequest
        })
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.post("/send", async (req, res) => {
    const { sessionId, userId, messageText } = req.body;
    if (!sessionId || !userId || !messageText) {
        return res.status(400).json({
            success: false,
            message: "sessionId and userId are required fields!"
        });
    }

    if (typeof messageText != "string") {
        return res.status(400).json({
            success: false,
            message: "messageText must be a string!"
        });
    }

    if (messageText.length == 0 || messageText == "") {
        return res.status(400).json({
            success: false,
            message: "messageText must be a non-empty string!"
        });
    }

    // prepare statements prevent sql injection attack, so do not check string

    if (!Number.isInteger(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "sessionId must be an integer!"
        });
    }

    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userId must be an integer!"
        });
    }

    try {
        await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const sendRequest = await sendMessage(sessionId, userId, messageText);



        return res.status(200).json({
            success: true,
            message: `message ${messageText} has been successfully sent to chat session with id ${sessionId} by user with id ${userId}!`,
            result: sendRequest
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

export default router;