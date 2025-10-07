import { get_db_connection } from '../rdbms.js';
import { extractHashtags, linkHashtagsToPost } from './hashtags.js';

const db = get_db_connection();

/**
 * Retrieves a post by its ID
 */
const getPostById = async (postId) => {
    const sql = 'SELECT * FROM posts WHERE post_id = ?';
    const result = await db.send_sql(sql, [postId]);

    if (result && result.length > 0 && result[0] && result[0][0]) {
        return result[0][0];
    }

    return null;
}

/**
 * Create new post and returns the post_id
 */
const createPost = async (userId, caption, imageUrl) => {
    try {
        const sql = `INSERT INTO posts (user_id, caption, image_url, timestamp) 
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
        `;
        const result = await db.send_sql(sql, [  // Use send_sql to return the post_id
            userId,
            caption,
            imageUrl
        ]);
        const postId = result[0].insertId;

        // Extract hashtags and stores them in the database
        if (caption.includes('#')) {
            const hashtags = extractHashtags(caption);
            if (hashtags.length > 0) {
                await linkHashtagsToPost(postId, hashtags);
            }
        }
        return postId; 
    } catch (error) {
        console.error('Error creating post:', error);
        throw error;
    }
}

export {
    createPost,
    getPostById
}