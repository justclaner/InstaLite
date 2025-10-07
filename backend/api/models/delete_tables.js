import { get_db_connection } from './rdbms.js';

const db = get_db_connection();

async function dropAllTables() {
	try {
		const sample_db = await db.connect();

		await sample_db.send_sql('DROP TABLE IF EXISTS chat_messages');
		await sample_db.send_sql('DROP TABLE IF EXISTS chat_participants');
		await sample_db.send_sql('DROP TABLE IF EXISTS user_recommendations');
		await sample_db.send_sql('DROP TABLE IF EXISTS post_recommendations');
		await sample_db.send_sql('DROP TABLE IF EXISTS hashtag_recommendations');
		await sample_db.send_sql('DROP TABLE IF EXISTS user_hashtags');
		await sample_db.send_sql('DROP TABLE IF EXISTS post_hashtags');
		await sample_db.send_sql('DROP TABLE IF EXISTS friends');
		await sample_db.send_sql('DROP TABLE IF EXISTS likes');
		await sample_db.send_sql('DROP TABLE IF EXISTS comments');
		await sample_db.send_sql('DROP TABLE IF EXISTS posts');
		await sample_db.send_sql('DROP TABLE IF EXISTS users');
		await sample_db.send_sql('DROP TABLE IF EXISTS chat_sessions');
		await sample_db.send_sql('DROP TABLE IF EXISTS hashtags');
		await sample_db.send_sql('DROP TABLE IF EXISTS actors');

		console.log('All tables dropped successfully.');
	} catch (error) {
		console.error('Error dropping tables:', error);
	} finally {
        await db.close();
    }
}

dropAllTables();
