package com.instalite.jokr.mysql;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

import com.instalite.jokr.config.Config;
import com.instalite.jokr.config.ConfigSingleton;

/**
 * An example of a manager for a "singleton" database connection.
 * From this we'll get a DatabaseAccess object that lets us execute
 * SQL commands (like INSERT or CREATE TABLE) and queries (like SELECT).
 * <p>
 * We want to use the <a href="https://refactoring.guru/design-patterns/singleton">*singleton* design pattern</a>
 * so we can, for instance, put a "mock object" to emulate the database connection.
 */
public class DatabaseSingleton {
    static DatabaseAccess theDatabase = null;
    private static final Logger logger = LogManager.getLogger(DatabaseSingleton.class);

    public static DatabaseAccess getSingleton() {
        Config config = ConfigSingleton.getInstance();
        if (theDatabase == null) {
            try {
                System.out.println("config.DATABASE_CONNECTION: " + config.DATABASE_CONNECTION);
                theDatabase = new DatabaseAccess(config.DATABASE_CONNECTION, 
                    config.DATABASE_USERNAME, config.DATABASE_PASSWORD);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
        return theDatabase;
    }

    /**
     * Used for mocking the database connection in tests.
     * @param db
     */
    public static void setDatabase(DatabaseAccess db) {
        theDatabase = db;
    }
}
