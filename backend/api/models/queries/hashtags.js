import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

/**
 * Extracts an array of #hashtags from a given text
 */
function extractHashtags(text) {
    return text.match(/#\w+/g) || [];
}

/**
 * Creates a new hashtag in the database
 * and returns the hashtag_id
 */
const createHashtag = async (hashtagText) => {
    const sql = `INSERT IGNORE INTO hashtags (hashtag_text) VALUES (?)`;
    const result = await db.send_sql(sql, [hashtagText]);
    console.log(result);
    return result[0].insertId;
}

/**
 * Retrieves a hashtag ID by its #text
 */
const getHashtagId = async (hashtagText) => {
    const sql = 'SELECT hashtag_id FROM hashtags WHERE hashtag_text = ?';
    const result = await db.send_sql(sql, [hashtagText]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0][0].hashtag_id;
    }

    return null;
}

/**
 * Retrieve a hashtag #text by its ID
 */
const getHashtagText = async (hashtagId) => {
    const sql = 'SELECT hashtag_text FROM hashtags WHERE hashtag_id = ?';
    const result = await db.send_sql(sql, [hashtagId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0][0].hashtag_text;
    }

    return null;
}

/**
* Links hashtags to a post in the database
*/
const linkHashtagsToPost = async (postId, hashtagTexts) => {
    for (const hashtagText of hashtagTexts) {
        // If hashtag exists, get its ID, otherwise create and get its id
        let hashtagId = await getHashtagId(hashtagText);

        if (!hashtagId) {
            try {
                hashtagId = await createHashtag(hashtagText);
            } catch (error) {
                if (error.code === 'ER_DUP_ENTRY') {
                    hashtagId = await getHashtagId(hashtagText);
                } else {
                    throw error;
                }
            }
        }

        if (!hashtagId) {
            throw new Error(`Failed to get hashtag ID for "${hashtagText}"`);
        }

        // Link to post
        const sql = `INSERT IGNORE INTO post_hashtags (post_id, hashtag_id) 
            VALUES (?, ?)
        `;
        await db.insert_items(sql, [postId, hashtagId]);
    }
}

/**
 * Get the top 10 hashtags used in posts,
 * returning the hashtag text and the count of posts
 */
const getTopHashtags = async () => {
    const sql = `
        SELECT h.hashtag_text, COUNT(ph.hashtag_id) AS count
        FROM post_hashtags ph
        JOIN hashtags h ON ph.hashtag_id = h.hashtag_id
        GROUP BY ph.hashtag_id, h.hashtag_text
        ORDER BY count DESC
        LIMIT 10
    `;
    const result = await db.send_sql(sql);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        console.log("Top hashtags: ", result[0]);
        return result[0];
    }

    return [];
}

/*
* Add a new user hashtag
*/
const addUserHashtag = async (userId, hashtagId) => {
    const sql = `INSERT INTO user_hashtags (user_id, hashtag_id) VALUES (?, ?)`;
    try {
        const result = await db.insert_items(sql, [userId, hashtagId]);
        //console.log(result);
        return result;
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            //console.log('User has already added this hashtag');
            return { error: 'User has already added this hashtag' };
        } else {
            console.error('Error adding user hashtag:', error);
            throw error;
        }
    }
}

/*
* Delete a user hashtag
*/
const deleteUserHashtag = async (userId, hashtagId) => {
    const sql = `DELETE FROM user_hashtags WHERE user_id = ? AND hashtag_id = ?`;
    const result = await db.delete_items(sql, [userId, hashtagId]);

    return result;
}

/*
* Get all hashtags for a user
*/
const getUserHashtags = async (userId) => {
    const sql = `SELECT h.hashtag_id, h.hashtag_text FROM user_hashtags u JOIN hashtags h ON u.hashtag_id = h.hashtag_id WHERE u.user_id = ?`;
    const result = await db.send_sql(sql, [userId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0];
    }

    return [];
}

export {
    extractHashtags,
    getHashtagId,
    getHashtagText,
    linkHashtagsToPost,
    createHashtag,
    getTopHashtags,
    addUserHashtag,
    deleteUserHashtag,
    getUserHashtags
}