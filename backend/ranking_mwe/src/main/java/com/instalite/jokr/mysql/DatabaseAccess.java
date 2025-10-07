package com.instalite.jokr.mysql;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Database connection management layer -- constructor creates a connection
 * to the database, and then we can query or execute statements against it
 */
public class DatabaseAccess implements AutoCloseable 
{
    private static final Logger logger = LogManager.getLogger(DatabaseAccess.class);
    Connection connection = null;
    
    /**
     * Attribute types for the database
     */
    public static enum ATTRIB_TYPE {STR, NUM, FLOAT, BOOLEAN};

    public class Updater implements AutoCloseable{
        public PreparedStatement statement;

        public Updater(String sql) throws SQLException {
            this.statement = connection.prepareStatement(sql);
        }

        public ResultSet executeQuery() throws SQLException {
            return statement.executeQuery();
        }

        public void setString(int index, String value) throws SQLException {
            statement.setString(index, value);
        }

        public void setInt(int index, int value) throws SQLException {
            statement.setInt(index, value);
        }

        public void setLong(int index, long value) throws SQLException {
            statement.setLong(index, value);
        }

        public void setFloat(int index, float value) throws SQLException {
            statement.setFloat(index, value);
        }

        public void setNull(int index) throws SQLException {
            statement.setNull(index, java.sql.Types.NULL);
        }

        public void addToBatch() throws SQLException {
            try {
                statement.addBatch();
            } catch (Exception e) {
                logger.error("Error adding to batch: " + e.getMessage());
                logger.error(statement);
                throw(e);
            }
        }

        public void executeBatch() throws SQLException {
            statement.executeBatch();
        }

        public void executeUpdate() throws SQLException {
            statement.executeUpdate();
        }

        public void close() throws SQLException {
            statement.close();
        }
    }

    // Initialize the connection
    public DatabaseAccess(String url, String user, String password) throws Exception {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (Exception ex) {
            logger.error("MySQL driver not found", ex);
            throw new RuntimeException("MySQL driver missing", ex);   // <-- instead of System.exit
        }
        
        try {
            logger.info("Connecting to {}", url);
            connection = DriverManager.getConnection(url, user, password);
            logger.info("Connected.");
        } catch (SQLException e) {
            logger.error("Cannot connect to DB", e);
            throw e;                       // <-- bubble the SQLException up
        }
    }

    public Updater getUpdater(String sql) throws SQLException {
        return new Updater(sql);
    }

    /**
     * Create an SQL table with the given name, columns, types, and keys
     */
    public void createTable(String name, List<String> columns, Map<String,ATTRIB_TYPE> types, Set<String> primaryKeys) {
        System.out.println("table being created below ------------------");
        StringBuilder sql = new StringBuilder("CREATE TABLE IF NOT EXISTS " + name + " (");
        String pkeys = "PRIMARY KEY (";
        StringBuilder fkeys = new StringBuilder();
        for (String column : columns) {
            sql.append(column + " ");
            switch (types.get(column)) {
                case STR:
                    sql.append("VARCHAR(255)"); //default 255
                    break;
                case NUM:
                    sql.append("INT");
                    break;
                case FLOAT:
                    sql.append("FLOAT");
                    break;
                case BOOLEAN:
                    sql.append("BOOLEAN");
                    break;
            }
            sql.append(", ");
        }
        System.out.println(primaryKeys.size());
        if (primaryKeys != null) {
            for (String key : primaryKeys) {
                //System.out.println(key);
                pkeys += key + ", ";
                fkeys.append(key + ", ");
            }
            pkeys = pkeys.substring(0, pkeys.length()-2) + "), ";
           // System.out.println(pkeys);
            sql.append(pkeys);
            fkeys.delete(fkeys.length() - 2, fkeys.length());
            System.out.println("\n" + fkeys + "\n");
            sql.append("FOREIGN KEY (" + fkeys.toString() + ") REFERENCES names (nconst)");
        } else {
            sql.delete(sql.length()-2, sql.length());
        }

        // if (foreignKeys != null) {
        //     sql.append(", ")
        //     for (String key : foreignKeys) {
        //         fkeys += "FOREIGN KEY (" + key + ") REFERENCES names(nconst), "
        //     }
        //     fkeys = fkeys.substring(0, fkeys.length() - 2);
        //     sql.append(fkeys);
        // }

        sql.append(");"); //closing parenthesis of table

        try {
            System.out.println("\n\n\n" + "SQL CREATING TABLE:\n");
            System.out.println(sql.toString());
            System.out.println("\n\n\n");
            executeSqlCommand(sql.toString());
            
            // Drop all just in case the table already exists
            executeSqlCommand("DELETE FROM " + name + ";");
        } catch (SQLException e) {
            logger.error("Error creating table: " + e.getMessage());
        }
    }

    /**

    /**
     * If we really want the SQL connection
     *
     * @return
     */
    public Connection getConnection() {
        return connection;
    }


    /**
     * Execute an SQL command that doesn't return anything.
     *
     * @param command
     * @throws SQLException
     */
    public void executeSqlCommand(String command) throws SQLException {
        Statement statement = connection.createStatement();
        try {
           statement.execute(command);
        } catch (SQLException e) {
            logger.error("Error executing command: " + e.getMessage());
            logger.error(command);
            throw e;
        }
    }

    /**
     * Expose prepared statements
     */
    public PreparedStatement prepareStatement(String sql) throws SQLException {
        return this.connection.prepareStatement(sql);
    }

    /**
     * Execute an SQL query and get back the result set
     *
     * @param query
     * @return
     * @throws SQLException
     */
    public ResultSet executeSqlQuery(String query) throws SQLException {
        Statement stmt = connection.createStatement();
        try {
            return stmt.executeQuery(query);
        } catch (SQLException e) {
            logger.error("Error executing query: " + e.getMessage());
            logger.error(query);
            throw e;
        }
    }

    /**
     * Close the connection
     */
    public void close() {
        try {
            connection.close();
            connection = null;
        } catch (SQLException e) {
            logger.error("Error closing connection: " + e.getMessage());
        }
    }


}
