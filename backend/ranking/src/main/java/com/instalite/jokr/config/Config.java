package com.instalite.jokr.config;

// import io.github.cdimascio.dotenv.Dotenv;

/**
 * Global configuration for NETS 2120 homeworks.
 * <p>
 * A better version of this would read a config file from the resources,
 * such as a YAML file. But our first version is designed to be simple
 * and minimal.
 *
 * @author zives
 */
 public class Config {
    public static String DATABASE_CONNECTION = "jdbc:mysql://instalite-1.c9l1l7pcttdj.us-east-1.rds.amazonaws.com:3306/instalite-1";
    public static String DATABASE_USERNAME = "admin";
    public static String DATABASE_PASSWORD = "jokrdb356!";
    public static String CHROMA_CLIENT_PORT = "8000";

    public static String SPARK_APP_NAME = "IMDBRelations";
    public static String SPARK_MASTER_URL = "local[*]";
    public static String SPARK_DRIVER_MEMORY = "10g";
    public static String SPARK_TESTING_MEMORY = "2147480000";

    public static Integer FIRST_N_ROWS = 10000;

    public static String JAR = "target/livy-mwe-1.0-SNAPSHOT.jar";

    /**
     * The path to the space-delimited social network data
     */
    public static String LOCAL_SPARK = "local[*]";

    // Retrieve AWS credentials from environment variables
    public static String ACCESS_KEY_ID = "";
    public static String SECRET_ACCESS_KEY = "";
    public static String SESSION_TOKEN = "";

    /**
     * How many RDD partitions to use?
     */
    public static int PARTITIONS = 5;

    public static String LIVY_HOST = "http://ec2-44-213-133-54.compute-1.amazonaws.com";
}