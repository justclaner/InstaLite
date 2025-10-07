import { get_db_connection, RelationalDB } from './rdbms.js';

// Database connection setup
const dbaccess = get_db_connection();

function sendQueryOrCommand(db, query, params = []) {
    return new Promise((resolve, reject) => {
        db.query(query, params, (err, results) => {
            if (err) {
                reject(err);
            } else {
                resolve(results);
            }
        });
    });
}

async function create_tables() {
    // 0. Actors
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS actors ( \
        actor_id VARCHAR(30), \
        actor_name VARCHAR(255) NOT NULL, \
        profile_photo_url VARCHAR(2048), \
        embedding BLOB \
    );')

    // 1. Users
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS users ( \
        user_id INT PRIMARY KEY AUTO_INCREMENT, \
        username VARCHAR(30) UNIQUE NOT NULL, \
        password_hash VARCHAR(255) NOT NULL, \
        first_name VARCHAR(30) NOT NULL, \
        last_name VARCHAR(30) NOT NULL, \
        birthday DATE, \
        affiliation VARCHAR(255), \
        email VARCHAR(255) UNIQUE NOT NULL, \
        profile_photo_url VARCHAR(2048), \
        actor_name VARCHAR(30), \
        actor_embedding BLOB, \
        last_seen TIMESTAMP \
    );')

    // --FOREIGN KEY (actor_id) REFERENCES actors(actor_id) \

    // 2. Posts
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS posts ( \
        post_id INT PRIMARY KEY AUTO_INCREMENT, \
        user_id INT NOT NULL, \
        caption TEXT, \
        image_url VARCHAR(2048), \
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP, \
        FOREIGN KEY (user_id) REFERENCES users(user_id) \
    );')

    // 3. Comments
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS comments ( \
        comment_id INT PRIMARY KEY AUTO_INCREMENT, \
        post_id INT NOT NULL, \
        user_id INT NOT NULL, \
        comment_text TEXT NOT NULL, \
        parent_comment_id INT, \
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP, \
        FOREIGN KEY (post_id) REFERENCES posts(post_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id), \
        FOREIGN KEY (parent_comment_id) REFERENCES comments(comment_id) \
    );')

    // 4. Likes
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS likes ( \
        post_id INT NOT NULL, \
        user_id INT NOT NULL, \
        UNIQUE (post_id, user_id), \
        FOREIGN KEY (post_id) REFERENCES posts(post_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id) \
    );')

    // 5. Friends
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS friends ( \
        user_id_1 INT NOT NULL, \
        user_id_2 INT NOT NULL, \
        PRIMARY KEY (user_id_1, user_id_2), \
        FOREIGN KEY (user_id_1) REFERENCES users(user_id), \
        FOREIGN KEY (user_id_2) REFERENCES users(user_id) \
    );')

    // 6. Hashtags
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS hashtags ( \
        hashtag_id INT PRIMARY KEY AUTO_INCREMENT, \
        hashtag_text VARCHAR(255) UNIQUE NOT NULL \
    );')

    // 7. Post Hashtags
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS post_hashtags ( \
        post_id INT NOT NULL, \
        hashtag_id INT NOT NULL, \
        PRIMARY KEY (post_id, hashtag_id), \
        FOREIGN KEY (post_id) REFERENCES posts(post_id), \
        FOREIGN KEY (hashtag_id) REFERENCES hashtags(hashtag_id) \
    );')

    // 8. User Hashtags
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS user_hashtags ( \
        user_id INT NOT NULL, \
        hashtag_id INT NOT NULL, \
        PRIMARY KEY (user_id, hashtag_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id), \
        FOREIGN KEY (hashtag_id) REFERENCES hashtags(hashtag_id) \
    );')

    // 9. Post Recommendations
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS post_recommendations ( \
        user_id INT NOT NULL, \
        post_id INT NOT NULL, \
        weight FLOAT NOT NULL, \
        PRIMARY KEY (user_id, post_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id), \
        FOREIGN KEY (post_id) REFERENCES posts(post_id) \
    );')

    // 10. User Recommendations
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS user_recommendations ( \
        user_id INT NOT NULL, \
        recommended_user_id INT NOT NULL, \
        strength FLOAT NOT NULL, \
        FOREIGN KEY (user_id) REFERENCES users(user_id), \
        FOREIGN KEY (recommended_user_id) REFERENCES users(user_id) \
    );')

    // 11. Chat Sessions
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS chat_sessions ( \
        session_id INT PRIMARY KEY AUTO_INCREMENT, \
        name VARCHAR(255) \
    );')

    // 12. Chat Participants
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS chat_participants ( \
        session_id INT NOT NULL, \
        user_id INT NOT NULL, \
        PRIMARY KEY (session_id, user_id), \
        FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id) \
    );')

    // 13. Chat Messages
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS chat_messages ( \
        message_id INT PRIMARY KEY AUTO_INCREMENT, \
        session_id INT NOT NULL, \
        user_id INT NOT NULL, \
        message_text TEXT NOT NULL, \
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP, \
        FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id) \
    );')

    // 14. Hashtag Recommendations
    await dbaccess.create_tables('CREATE TABLE IF NOT EXISTS hashtag_recommendations ( \
        user_id INT NOT NULL, \
        hashtag_id INT NOT NULL, \
        strength FLOAT NOT NULL, \
        PRIMARY KEY (user_id, hashtag_id), \
        FOREIGN KEY (user_id) REFERENCES users(user_id), \
        FOREIGN KEY (hashtag_id) REFERENCES hashtags(hashtag_id) \
    );')
}

console.log('Creating tables');

async function create_populate() {
    await dbaccess.connect();
    await create_tables();
    console.log('Tables created');
}

create_populate().then(() => {
    console.log('Done');
    dbaccess.close();
}).catch((err) => {
    console.error(err);
    dbaccess.close();
}
).finally(() => {
    process.exit(0);
});

