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
    public static String ACCESS_KEY_ID = "ASIA2S34BBOXVYJVJA27";
    public static String SECRET_ACCESS_KEY = "yxJ0NATvjbbhUYcDpPnocKmSS2tD9RC7BEJyHaIC";
    public static String SESSION_TOKEN = "IQoJb3JpZ2luX2VjENj//////////wEaCXVzLXdlc3QtMiJHMEUCIQDKr4wuquADIdTuafq/edmNjqkiN0dfr5ZtjBGPri93JAIgSORDq9Z61gouyWbeyUtC2nVB673y+TURicxNuWwscnEqtgIIgf//////////ARABGgw3Mjc3MjAyMDExMzUiDMz5GS/bE9NPbxtEEyqKAnNGZY06ura72+dSn6WLdmmspYXeqwj3+yqKp0Gvn09BNmITCCSSJgd6eOMAzJCf3dPTUFU+mXaoJ/ZmYK4YuUHAsS8EKk269+L3sAM4OLEC9vHEKPx8wshw6YBHQhNWR4zcnXpOnr4bdZCvMAXY/zIC3hzf4zFvnGteFqlavhtdPgFy2h+HB86s1RHLvvx5V90I0FexkQKtYhzSK6yCCt6inTs7WQ76cTSxnRaVgRIiVG6SdQtwLiVDDlaKuJ7pLvCqvLKJrOFsIQlWpaSWMcm0QkTooBthUoHR+jrs6u8PPrfgesmNgPVIjo8liP4WGQGFVeF/Zo6xlveFEse4PbtGOdIcrD2ZbJ2VMMX79MAGOp0B7BAgLXofS5PH5jH4PEqdYfKt2RWXLLsIZL8rVBbkgaxxGUv+mmQisT41au/j+bc210XvFjsKEf97wi2Kbs2cJFij4tw6qGutg+vJRk4ACaam3IgxrorTVNzbaD+ccREH2Vyu19GPt1o7U24k3owEmCD6+iXQiDqOWb9sU+sXQRxHGWR4xi/7weVHcgDT+K/d0N/PLWhxmzMLe28HJw==";

    /**
     * How many RDD partitions to use?
     */
    public static int PARTITIONS = 5;

    public static String LIVY_HOST = "http://ec2-44-213-133-54.compute-1.amazonaws.com";
}