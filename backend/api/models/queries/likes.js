import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

/**
 * An user likes a post
 */
const likePost = async (postId, userId) => {
    const sql = `INSERT INTO likes (post_id, user_id) VALUES (?, ?)
    `;

    try {
        const result = await db.insert_items(sql, [postId, userId]);
        return result;
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            console.log('User has already liked this post');
            return { error: 'User has already liked this post' };
        } else {
            console.error('Error liking post:', error);
            throw error;
        }
    }

}

/**
 * An user unlikes a post
 */
const unlikePost = async (postId, userId) => {
    const sql = `DELETE FROM likes WHERE post_id = ? AND user_id = ?`;

    const result = await db.delete_items(sql, [postId, userId]);

    return result;
}

/**
 * Gets the number of likes for a post
 */
const getNumLikesPost = async (postId) => {
    const sql = `SELECT COUNT(*) AS num_likes FROM likes WHERE post_id = ?`;
    const result = await db.send_sql(sql, [postId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0][0].num_likes;
    }

    return 0;
}

/**
 * Check if user has liked a post
 */
const checkUserLiked = async (userId, postId) => {
    const sql = `SELECT COUNT(*) AS liked FROM likes WHERE user_id = ? AND post_id = ?`;
    const result = await db.send_sql(sql, [userId, postId]);
    if (result[0][0].liked == 0) {
        return false;
    }
    return true;
}

export {
    likePost,
    unlikePost,
    getNumLikesPost,
    checkUserLiked
}