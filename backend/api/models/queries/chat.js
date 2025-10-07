import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

const isUserInChat = async (sessionId, userId) => {
    try {
        const sql = `SELECT 1 FROM chat_participants WHERE session_id = ? AND user_id = ?;`;
        const result = await db.send_sql(sql, [sessionId, userId]);
        return result[0].length > 0;
    } catch (error) {
        console.error('Error checking user in chat:', error);
        throw error;
    }
}

/**
 * Create a new chat session with an
 * array of user IDs and returns the chat session ID
 */
const createChatSession = async (name, userIds) => {
    try {
        // Create the chat session
        console.log("creating chat session");
        console.log(userIds);
        const createChatSessionSql = `INSERT INTO chat_sessions (name) VALUES (?);`;
        const result = await db.send_sql(createChatSessionSql, [name || null]);
        const chatSessionId = result[0].insertId;
        //console.log('Chat session created with ID:', chatSessionId);

        // Add users into the chat session
        const insertParticipantsSql = `INSERT INTO chat_participants (session_id, user_id) VALUES (?, ?);`;
        const insertPromises = userIds.map(userId => {
            return db.send_sql(insertParticipantsSql, [chatSessionId, userId]);
        });
        await Promise.all(insertPromises);
        return chatSessionId;
    } catch (error) {
        console.error('Error creating chat session:', error);
        throw error;
    }
}

/**
 * Add a user to an existing chat session
 */
const addUserToChatSession = async (sessionId, userId) => {
    try {
        // Check if session exists
        const checkSessionSql = `SELECT 1 FROM chat_sessions WHERE session_id = ?;`;
        const sessionResult = await db.send_sql(checkSessionSql, [sessionId]);
        if (sessionResult[0].length === 0) {
            console.log('Chat session does not exist.');
            return { error: 'Chat session does not exist' };
        }
        // Check if user exists
        const checkUserSql = `SELECT 1 FROM users WHERE user_id = ?;`;
        const userResult = await db.send_sql(checkUserSql, [userId]);
        if (userResult[0].length === 0) {
            return { error: 'User does not exist' };
        }
        // Check if the user is already a participant
        const isParticipant = await isUserInChat(sessionId, userId);
        if (isParticipant) {
            console.log('User is already a participant in this chat session.');
            return { error: 'User is already a participant in this chat session' };
        }
        // Add the user to the chat session
        const insertParticipantSql = `INSERT INTO chat_participants (session_id, user_id) VALUES (?, ?);`;
        return await db.insert_items(insertParticipantSql, [sessionId, userId]);
    } catch (error) {
        console.error('Error adding user to chat session:', error);
        throw error;
    }
}


/**
 * Remove a user from a chat session 
 */
const removeUserFromChatSession = async (sessionId, userId) => {
    try {
        const isParticipant = await isUserInChat(sessionId, userId);
        if (!isParticipant) {
            return { error: 'User is not a participant in this chat session' };;
        }

        // Check if the user is the last participant
        const countParticipantsSql = `SELECT COUNT(*) as count FROM chat_participants WHERE session_id = ?;`;
        const result = await db.send_sql(countParticipantsSql, [sessionId]);
        const count = result[0][0].count;
        // console.log('Number of participants:', count);
        // console.log('User ID:', userId);
        if (count == 1) {
            // // Delete the chat session and previous messages and user 
            const deleteParticipantsSql = `DELETE FROM chat_participants WHERE session_id = ? AND user_id = ?;`;
            await db.send_sql(deleteParticipantsSql, [sessionId, userId]);
            const deleteSessionSql = `DELETE FROM chat_sessions WHERE session_id = ?;`;
            await db.send_sql(deleteSessionSql, [sessionId]);
            const deleteMessagesSql = `DELETE FROM chat_messages WHERE session_id = ?;`;
            await db.send_sql(deleteMessagesSql, [sessionId]);
            console.log('Chat session deleted as the last participant left.');
        } else {
            // Remove the user from the chat session
            const deleteParticipantSql = `DELETE FROM chat_participants WHERE session_id = ? AND user_id = ?;`;
            await db.send_sql(deleteParticipantSql, [sessionId, userId]);
        }
    } catch (error) {
        console.error('Error removing user from chat session:', error);
        throw error;
    }
}

/**
 * Send a message to a chat session
 */
const sendMessage = async (sessionId, userId, messageText) => {
    try {
        const isParticipant = await isUserInChat(sessionId, userId);
        if (!isParticipant) {
            console.log('User is not a participant in this chat session.');
            return;
        }

        // Message cannot be empty
        if (!messageText || messageText.trim() === '') {
            console.log('Message text cannot be empty.');
            return;
        }
        const insertMessageSql = `INSERT INTO chat_messages (session_id, user_id, message_text) VALUES (?, ?, ?);`;
        return await db.insert_items(insertMessageSql, [sessionId, userId, messageText]);
    } catch (error) {
        console.error('Error sending message:', error);
        throw error;
    }
}

/**
 * Get messages for a chat session
 */
const getMessagesForSession = async (sessionId) => {
    try {
        const sql = `
            SELECT cm.message_id, cm.session_id, u.user_id, cm.message_text, cm.timestamp, u.username, u.profile_photo_url
            FROM chat_messages cm
            JOIN users u ON cm.user_id = u.user_id
            WHERE cm.session_id = ?
            ORDER BY cm.timestamp ASC;
        `;
        const result = await db.send_sql(sql, [sessionId]);
        console.log('Messages for session:', result[0]);
        return result[0];
    } catch (error) {
        console.error('Error getting messages for session:', error);
        throw error;
    }
}

const getPreviousSession = async (userId1, userId2) => {
    if (userId1 == userId2) {
        return -1;
    }
    console.log(`query for session with userId ${userId1}, ${userId2}`);
    console.log(userId1, userId2);
    try {
        const sql = `
            SELECT chat_sessions.session_id, u1.user_id AS userId1, u2.user_id AS userId2 
            FROM chat_participants u1 JOIN chat_sessions ON u1.session_id = chat_sessions.session_id 
            JOIN chat_participants u2 ON chat_sessions.session_id = u2.session_id 
            WHERE u1.user_id = ? AND u2.user_id = ?
            ORDER BY chat_sessions.session_id 
            LIMIT 1
        `
        const result = await db.send_sql(sql, [userId1, userId2]);
        console.log("queried for previous sessions");
        console.log(result);
        if (result[0].length == 0) {
            return [];
        }
        //console.log("Queried for previous sessions: ", result);
        return result[0][0];
    } catch (error) {
        console.error('Error getting messages for session:', error);
        throw error;
    }
}

const getNextAvailableSessionId = async () => {
    try {
        const sql = `SELECT session_id FROM chat_sessions ORDER BY session_id DESC LIMIT 1`;
        const result = await db.send_sql(sql);
        if (result[0].length == 0) {
            return 0;
        }

        return result[0][0].session_id + 1;
    } catch (error) {
        console.error('Error getting next available session id', error);
        throw error;
    }
}

const getUsersInSession = async (session_id) => {
    try {
        const sql = `SELECT user_id FROM chat_participants WHERE session_id = ${session_id}`;
        const result = await db.send_sql(sql);
        return result[0];
    } catch (error) {
        console.error('Error getting next available session id', error);
        throw error;
    }
}

export {
    createChatSession,
    addUserToChatSession,
    removeUserFromChatSession,
    sendMessage,
    isUserInChat,
    getMessagesForSession,
    getPreviousSession,
    getNextAvailableSessionId,
    getUsersInSession
}