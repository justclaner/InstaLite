import { get_db_connection } from '../rdbms.js';
import { extractHashtags, linkHashtagsToPost } from './hashtags.js';

const db = get_db_connection();

/**
 * Creates a new comment in the database
 */
const createComment = async (postId, userId, commentText, parentCommentId) => {
    const sql = `INSERT INTO comments (post_id, user_id, comment_text, parent_comment_id, timestamp) 
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `;
    const result = await db.send_sql(sql, [
        postId,
        userId,
        commentText,
        parentCommentId
    ]);

    const commentId = result[0].insertId;

    // Extract hashtags and stores them in the database
    if (commentText.includes('#')) {
        const hashtags = extractHashtags(commentText);
        if (hashtags.length > 0) {
            await linkHashtagsToPost(postId, hashtags);
        }
    }

    return commentId;
}

/**
 * Retrieves a comment by the comment ID
 */
const getCommentById = async (commentId) => {
    const sql = 'SELECT * FROM comments WHERE comment_id = ?';
    const result = await db.send_sql(sql, [commentId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0][0];
    }

    return null;
}

/**
 * Retrieves all comments from a post
 */
const getCommentsByPostId = async (postId) => {
    const sql = `SELECT * FROM comments WHERE post_id = ? ORDER BY timestamp DESC`;
    const result = await db.send_sql(sql, [postId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0];
    }

    return [];
}

/**
 * Retrieves all root comments from a post
 */
const getRootCommentsByPostId = async (postId) => {
    const sql = `SELECT * FROM comments WHERE post_id = ? AND parent_comment_id IS NULL ORDER BY timestamp DESC`;
    const result = await db.send_sql(sql, [postId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0];
    }

    return [];
}

/**
 * Gets replies of a comment
 * @param {Integer} commentId 
 * @returns 
 */
const getReplies = async (commentId) => {
    const sql = `SELECT * FROM comments WHERE parent_comment_id = ? ORDER BY timestamp ASC`;
    const result = await db.send_sql(sql, [commentId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0];
    }

    return [];
}

export {
    createComment,
    getCommentById,
    getCommentsByPostId,
    getRootCommentsByPostId,
    getReplies
}