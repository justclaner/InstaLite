import { get_db_connection } from '../rdbms.js';

const db = get_db_connection();

const addActor = async (actor_id, name, embedding) => {
    const sql = 'INSERT INTO actors (actor_id, name, profile_photo_url, embedding)'
        + ' VALUES (?, ?, ?)';

    const [result] = await db.send_sql(sql, [actor_id, name, embedding, embedding]);
    return result;
}

const getActorByActorId = async (actor_id) => {
    const sql = 'SELECT * FROM actors WHERE actor_id = ?';
    const result = await db.send_sql(sql, [actor_id]);
    return result[0][0];
}

const getActorByUserId = async (user_id) => {
    const sql = 'SELECT * FROM actors WHERE user_id = ?';
    const result = await db.send_sql(sql, [user_id]);
    return result[0][0];
}

export {
    addActor,
    getActorByActorId,
    getActorByUserId
}