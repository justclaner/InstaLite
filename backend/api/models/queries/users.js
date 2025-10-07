import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

/**
 * Check if user exists in the database
 */
const checkUserExists = async (username) => {
    const sql = 'SELECT * FROM users WHERE username = ? ';
    const result = await db.send_sql(sql, [username]);
    return result[0].length > 0;
}

/**
 * Check if a foreign user exists in the database
 */
const checkForeignUserExists = async (username, site) => {
    const sql = 'SELECT * FROM users WHERE username = ? AND affiliation = ?';
    const result = await db.send_sql(sql, [username, site]);
    return result[0].length > 0;
}

/**
 * Get a foreign user by username and site
 */
const getForeignUser = async (username, site) => {
    const sql = 'SELECT * FROM users WHERE username = ? AND affiliation = ?';
    const result = await db.send_sql(sql, [username, site]);

    if (result[0].length === 0) {
        return null;
    }

    return result[0][0];
}

/**
 * Create a new user and return the user ID
 */
const createUser = async (userData) => {
    const sql = `INSERT INTO 
        users (username, password_hash, first_name, last_name, birthday, affiliation, email, profile_photo_url) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await db.send_sql(sql, [
        userData.username,
        userData.password_hash,
        userData.first_name,
        userData.last_name,
        userData.birthday,
        userData.affiliation,
        userData.email,
        userData.profile_photo_url
    ]);

    return result[0].insertId;
}

/**
 * Retrieves a user by the username
 */
const getUserByUsername = async (username) => {
    console.log(`getting user with username ${username}`);
    const sql = 'SELECT * FROM users WHERE username = ?';
    const result = await db.send_sql(sql, [username]);
    // console.log(result);
    if (result[0].length === 0) {
        return null;
    }

    return result[0][0];
}


/**
 * Get user details (username & pfp) by id
 */
const getUserinfo = async (userId) => {
    try {
        const sql = `
        SELECT username, profile_photo_url
        FROM users
        WHERE user_id = ?;
      `;
        const result = await db.send_sql(sql, [userId]);
        if (result[0].length === 0) return null;
        return result[0][0];
    } catch (error) {
        console.error("Error getting user details by ID:", error);
        throw error;
    }
};


/**
 * Retrieves a user by the ID
 */
const getUserById = async (userId) => {
    const sql = 'SELECT * FROM users WHERE user_id = ?';
    const result = await db.send_sql(sql, [userId]);

    //console.log(result[0][0])

    if (result[0].length === 0) {
        return null;
    }

    return result[0][0];
}

/**
 * Updates a user's information
 */
const updateUser = async (userId, userData) => {
    let sql = `UPDATE users SET `;
    const insertArr = [];

    if (userData.username) {
        sql += " username = ?,"
        insertArr.push(userData.username);
    }

    if (userData.password_hash) {
        sql += " password_hash = ?,"
        insertArr.push(userData.password_hash);
    }

    if (userData.first_name) {
        sql += " first_name = ?,"
        insertArr.push(userData.first_name);
    }

    if (userData.last_name) {
        sql += " last_name = ?,"
        insertArr.push(userData.last_name);
    }

    if (userData.birthday) {
        sql += " birthday = ?,"
        insertArr.push(userData.birthday);
    }

    if (userData.affiliation) {
        sql += " affiliation = ?,"
        insertArr.push(userData.affiliation);
    }

    if (userData.email) {
        sql += " email = ?,"
        insertArr.push(userData.email);
    }

    if (userData.profile_photo_url) {
        sql += " profile_photo_url = ?,"
        insertArr.push(userData.profile_photo_url);
    }

    if (userData.actor_name) {
        sql += " actor_name = ?,"
        insertArr.push(userData.actor_name);
    }

    if (userData.actor_embedding) {
        sql += " actor_embedding = ?,"
        insertArr.push(userData.actor_embedding);
    }

    if (userData.actor_id) {
        sql += " actor_id = ?,"
        insertArr.push(userData.actor_id);
    }

    // If nothing to update, return or throw an error
    if (insertArr.length === 0) {
        throw new Error("No valid fields provided to update");
    }

    //remove trailing comma
    sql = sql.slice(0, -1);

    sql += ` WHERE user_id = ?`

    insertArr.push(userId);

    const result = await db.update_items(sql, insertArr);

    return result;
}

/**
 * Delete a user by the user ID
 */
const deleteUser = async (userId) => {
    const sql = 'DELETE FROM users WHERE user_id = ?';
    const result = await db.delete_items(sql, [userId]);

    return result;
}

export {
    checkUserExists,
    createUser,
    getUserByUsername,
    getUserinfo,
    getUserById,
    updateUser,
    deleteUser,
    checkForeignUserExists,
    getForeignUser
};