import { get_db_connection } from './rdbms.js';

const db = get_db_connection();

export async function deleteFromAllTables() {
    try {
        console.log("Deleting from tables now...");
        const sample_db = await db.connect();

        await sample_db.send_sql('DELETE FROM chat_messages');
        await sample_db.send_sql('DELETE FROM chat_participants');
        await sample_db.send_sql('DELETE FROM user_recommendations');
        await sample_db.send_sql('DELETE FROM post_recommendations');
        await sample_db.send_sql('DELETE FROM hashtag_recommendations');
        await sample_db.send_sql('DELETE FROM user_hashtags');
        await sample_db.send_sql('DELETE FROM post_hashtags');
        await sample_db.send_sql('DELETE FROM friends');
        await sample_db.send_sql('DELETE FROM likes');
        await sample_db.send_sql('DELETE FROM comments');
        await sample_db.send_sql('DELETE FROM posts');
        await sample_db.send_sql('DELETE FROM users');
        await sample_db.send_sql('DELETE FROM chat_sessions');
        await sample_db.send_sql('DELETE FROM hashtags');
        await sample_db.send_sql('DELETE FROM actors');

        console.log('Deleted from all tables successfully');
    } catch (error) {
        console.error('Error deleting from tables: ', error);
    } finally {
        await db.close();
    }
}

deleteFromAllTables();
