package com.instalite.jokr.config;

// import io.github.cdimascio.dotenv.Dotenv;

public class ConfigSingleton {
    public static Config config = null;    

    public static Config getInstance() {
        // if (config != null)
        //     return config;

        config = new Config();
        // Dotenv dotenv = Dotenv.configure().load();

        // config.DATABASE_CONNECTION = "jdbc:mysql://" + dotenv.get("DATABASE_SERVER") + ":3306/" + dotenv.get("DATABASE_NAME");
        // config.DATABASE_USERNAME = dotenv.get("DATABASE_USER", "admin");
        // config.DATABASE_PASSWORD = dotenv.get("DATABASE_PASSWORD", "jokrdb356!");
        // config.CHROMA_CLIENT_PORT = dotenv.get("CHROMA_CLIENT_PORT", "8000");

        // // Retrieve AWS credentials from environment variables
        // config.ACCESS_KEY_ID = dotenv.get("ACCESS_KEY_ID", "ASIA2S34BBOX7FE6NYSC");
        // config.SECRET_ACCESS_KEY = dotenv.get("SECRET_ACCESS_KEY", "jEC5IZyxj9ZV7+dvUp8Hz+PdkmJrSxuEC7hYTIVw");
        // config.SESSION_TOKEN = dotenv.get("SESSION_TOKEN", "IQoJb3JpZ2luX2VjEIj//////////wEaCXVzLXdlc3QtMiJGMEQCIHw2E/IRtLb2PpIed52vW1gYqghXHF/2GSVHDzuYPP/3AiB2oR47DG4MDS6102pUeCrDDu2T2JECw9gmPlrjrDuiUSqtAggxEAEaDDcyNzcyMDIwMTEzNSIMF142E8wTDmE0fDgZKooCGn4sHsJikp+1VYGKf0EbGZRELqQ+A2yr4TOu7t42loNBIYpcwuyj0YmPb0C773eipFCb1eqDd6jtcep5mKvwqrsOc51jtL9DFh7C5ByX8Ms1JhTzopMFQ47iQnIhqhCXc/D0ZDrwAbnS0zB9N7sZdieZPyEFatswEu9z3HdmTTUj2k3E7aTmthpBE8Fw6NGYDHq15tLPF86//YRejKZN2CBcr50hf84Jqmm5Gp9SYuComcIzektEEAjUY0w6IflU5cvL5p9zNnIIADrJ0erpFxEAv+SdbPSI/Il+N4MHlhHRhqSAYXix0quFUOu/s3BM+5N+HxpDXOtUbCGwVM8fhvtsY8bWDCjvjnsw+LrjwAY6ngHxJB7h5o3KQvyywsXqwvLn6Ww9A/EkSIa1Y5L5yx+iBpACHtHXlJbpN5no4MbWZrxPcSU8n5zLZcTfjzchDP4SB+BBTA+aACGTQDlI6db81VpE6jqCdq7nuCq/s27MKEFd4rGvhIaM5/cDYtwRSdqzNurujEzOOeqynW6L5FLgxWE2EvmwgjK6UBrwb5j1I48hgA7j7M6OlI7rf1xYFw==");

        // config.FIRST_N_ROWS = Integer.parseInt(dotenv.get("FIRST_N_ROWS", "10000"));

        // config.SPARK_APP_NAME = dotenv.get("SPARK_APP_NAME", "IMDBRelations");
        // config.SPARK_MASTER_URL = dotenv.get("SPARK_MASTER_URL", "local[*]");
        // config.SPARK_DRIVER_MEMORY = dotenv.get("SPARK_DRIVER_MEMORY", "10g");
        // config.SPARK_TESTING_MEMORY = dotenv.get("SPARK_TESTING_MEMORY", "2147480000");

        // config.LIVY_HOST = dotenv.get("LIVY_HOST", "http://ec2-44-213-133-54.compute-1.amazonaws.com");
        return config;
    }
}