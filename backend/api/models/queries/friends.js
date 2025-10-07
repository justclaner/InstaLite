import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

/**
 * Get friends belonging to a user
 */

const getFriends = async (userId) => {
    try {
        //const sql = `SELECT u.* FROM users u JOIN friends f ON f.user_id_1 = u.user_id OR f.user_id_2 = u.user_id`;
        const sql = `SELECT u.* FROM users u
            WHERE u.user_id IN (
                SELECT user_id_2 FROM friends WHERE user_id_1 = ?
                UNION
                SELECT user_id_1 FROM friends WHERE user_id_2 = ?
            );
        `;
        const result = await db.send_sql(sql, [userId, userId, userId]);
        //console.log(result[0]);
        return result[0];
    } catch (error) {
        console.error("Couldn't retrieve friends of the user", error);
        throw error;
    }
}

/**
 * Get non-friends of a user
 */
const getNonFriends = async (userId) => {
    try {
        const friends = await getFriends(userId);

        const allUsersSql = `SELECT user_id, username FROM users`;

        const usersResult = await db.send_sql(allUsersSql);

        const users = usersResult[0];

        let nonFriends = [];

        let friendIds = new Set();
        for (let i = 0; i < friends.length; i++) {
            friendIds.add(friends[i].user_id);
        }
        console.log(friendIds);

        for (let i = 0; i < users.length; i++) {
            if (!friendIds.has(users[i].user_id)) {
                const data = {
                    user_id: users[i].user_id,
                    username: users[i].username
                };
                console.log(data);
                nonFriends.push(data);
            }
        }

        return nonFriends;
    } catch (error) {
        console.error("Couldn't retrieve non-friends of the user", error);
        throw error;
    }
}

/**
 * Add 2 users as friends
 */
const addFriend = async (user1, user2) => {
    try {
        const sql = `INSERT INTO friends (user_id_1, user_id_2) VALUES (?, ?)`;
        const [id1, id2] = user1 < user2 ? [user1, user2] : [user2, user1];
        const result = await db.insert_items(sql, [id1, id2]);

        return result;
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return { error: 'Friendship already exists' };
        } else {
            console.error('Error adding friend:', error);
            throw error;
        }
    }
}

/**
 * Remove friends between 2 users
 */
const removeFriend = async (user1, user2) => {
    const sql = `DELETE FROM friends WHERE user_id_1 = ? AND user_id_2 = ?`;
    const result = await db.delete_items(sql, [user1, user2]);
    return result;
}

export {
    getFriends,
    getNonFriends,
    addFriend,
    removeFriend
}