import request from "supertest";
import server from "../../index.js";
import { get_db_connection, set_db_connection } from '../../models/rdbms.js';

const db = get_db_connection();
let conn;
beforeAll(async () => {
    conn = await db.connect();
    set_db_connection(conn);
})

describe("users", () => {
    it('test existing user by username', async () => {
        const res = await request(server).get("/users/username/user2");
        //console.log(res);
        expect(res.statusCode).toEqual(200);
        const resBody = JSON.parse(res.text);
        //console.log(resBody);
        expect(resBody.success).toEqual(true);
        expect(resBody.user.username).toEqual('user2');
        expect(resBody.user.password_hash).toEqual('password_hash2');
        expect(resBody.user.first_name).toEqual('First2');
        expect(resBody.user.last_name).toEqual('Last2');
    });
    //test existing user by id

    //test nonexistent user by username

    //test nonexistent user by id
})

/**
 * Shutdown the database connection
 */
afterAll(async () => {
    await db.close();
    await new Promise(resolve => setTimeout(() => resolve(), 50)); // avoid jest open handle error
    console.log('Tests are completed.');
});
