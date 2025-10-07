import fs from 'fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config()

const configFile = fs.readFileSync('backend/api/config.json', 'utf8');
const config = JSON.parse(configFile);

/**
 * Implementation of a singleton pattern for database connections
 */

let the_db = null;

class RelationalDB {
    pool = null;
    dbconfig = null;

    constructor() {
        this.dbconfig = { ...config.database };
        // if (process.env.DATABASE_USER) {
        //     this.dbconfig.host = process.env.DATABASE_SERVER;
        //     this.dbconfig.database = process.env.DATABASE_NAME;
        //     this.dbconfig.user = process.env.DATABASE_USER;
        //     this.dbconfig.password = process.env.DATABASE_PASSWORD;
        // }
        this.pool = null;
    }

    setInfo(dbserver, dbname, dbuser, dbpassword) {
        this.dbconfig = {
            host: dbserver,
            database: dbname,
            user: dbuser,
            password: dbpassword
        };

        // tear down any existing pool
        if (this.pool) {
            this.pool.end();
            this.pool = null;
            the_db = null;
        }

        return this;
    }

    async connect() {
        if (!this.pool) {
            console.log('Creating MySQL pool with config', this.dbconfig);
            this.pool = mysql.createPool({
                ...this.dbconfig,
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0
            });
        }

        // if (this.conn != null)
        //     return this;

        // console.log("New connection request");
        // // Connect to MySQL
        // console.log(this.dbconfig);
        // var conn = await mysql.createConnection(this.dbconfig);
        // if (this.conn == null) {
        //     console.log("New connection used");
        //     this.conn = conn;
        // } else {
        //     console.log("New connection discarded");
        //     conn.close();
        // }

        return this;
    }

    /**
     * Gracefully close the database connection and deallocate the main object
     */
    async close() {
        if (this.pool) {
            await this.pool.end();
            this.pool = null;
            the_db = null;
        }

        // if (this.conn) {
        //     this.conn.end();
        //     this.conn = null;
        //     the_db = null;
        // }
    }

    /**
     * Sends an SQL query to the database
     * 
     * @param {*} query 
     * @param {*} params 
     * @returns promise
     */
    async send_sql(sql, params = []) {
        await this.connect();
        // console.log(sql, params);
        return this.pool.query(sql, params);
    }

    /**
     * Sends an SQL CREATE TABLES to the database
     * 
     * @param {*} query 
     * @param {*} params 
     * @returns promise
     */
    async create_tables(query, params = []) {
        return this.send_sql(query, params);
    }

    /**
     * Executes an SQL INSERT request
     * 
     * @param {*} query 
     * @param {*} params 
     * @returns The number of rows inserted
     */
    async insert_items(query, params = []) {
        const [result] = await this.send_sql(query, params);
        return result.affectedRows;
    }

    /**
     * Executes an SQL DELETE request
     * 
     * @param {*} query 
     * @param {*} params 
     * @returns The number of rows deleted
     */
    async delete_items(query, params = []) {
        const [result] = await this.send_sql(query, params);
        return result.affectedRows;
    }

    /**
     * Executes an SQL UPDATE request
     * 
     * @param {*} query
     * @param {*} params
     * @returns The number of rows updated
     */
    async update_items(query, params = []) {
        const [result] = await this.send_sql(query, params);
        return result.affectedRows;
    }
};

/**
 * For mocking
 * 
 * @param {*} db 
 */
function set_db_connection(db) {
    the_db = db;
}

/**
 * Get a connection to the MySQL database
 * 
 * @returns An SQL connection object or mock object
 */
function get_db_connection() {
    if (!the_db) {
      the_db = new RelationalDB();
    }
    return the_db;
}

export {
    get_db_connection,
    set_db_connection,
    RelationalDB
};

