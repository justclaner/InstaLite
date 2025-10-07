import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

/**
 * Adds a post recommendation for a user
 */
const addPostRecommendation = async (userId, postId, weight) => {
    const sql = `INSERT INTO post_recommendations (user_id, post_id, weight) VALUES (?, ?, ?)`;

    try {
        const result = await db.insert_items(sql, [userId, postId, weight]);
        return result;
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return { error: 'Post recommendation already exists' };
        } else {
            console.error('Error adding post recommendation:', error);
            throw error;
        }
    }
}

/**
 * Delete a post recommendation for a user
 */
const deletePostRecommendation = async (userId, postId) => {
    const sql = `DELETE FROM post_recommendations WHERE user_id = ? AND post_id = ?`;

    try {
        const result = await db.delete_items(sql, [userId, postId]);
        return result;
    } catch (error) {
        console.error('Error deleting post recommendation:', error);
        throw error;
    }
}

/**
 * Gets all post recommendations for a user
 */
const getPostRecommendations = async (userId) => {
    const sql = `SELECT post_id, weight FROM post_recommendations WHERE user_id = ? ORDER BY weight DESC`;

    try {
        const result = await db.send_sql(sql, [userId]);
        return result[0];
    } catch (error) {
        console.error('Error getting post recommendations:', error);
        throw error;
    }
}

/*
* Add a hashtag recommendation
*/
const addHashtagRecommendation = async (userId, hashtagId, strength) => {
    const sql = `
        INSERT INTO hashtag_recommendations (user_id, hashtag_id, strength) 
        VALUES (?, ?, ?) 
        ON DUPLICATE KEY UPDATE strength = VALUES(strength);
    `;
    try {
        const result = await db.insert_items(sql, [userId, hashtagId, strength]);
        return result;
    } catch (error) {
        console.error('Error creating hashtag recommendation:', error);
        throw error;
    }
}

const getTopRecommendedHashtags = async (userId, limit) => {
    const sql = `
        SELECT hashtag_id, strength 
        FROM hashtag_recommendations 
        WHERE user_id = ? 
        ORDER BY strength DESC 
        LIMIT ?
    `;
    const result = await db.send_sql(sql, [userId, limit]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0];
    }

    return [];
}

const deleteHashtagRecommendation = async (userId, hashtagId) => {
    const sql = `DELETE FROM hashtag_recommendations WHERE user_id = ? AND hashtag_id = ?`;

    try {
        const result = await db.delete_items(sql, [userId, hashtagId]);
        return result;
    } catch (error) {
        console.error('Error deleting hashtag recommendation:', error);
        throw error;
    }
}

export {
    addPostRecommendation,
    deletePostRecommendation,
    getPostRecommendations,
    addHashtagRecommendation,
    getTopRecommendedHashtags,
    deleteHashtagRecommendation
}