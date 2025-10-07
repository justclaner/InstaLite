package com.instalite.jokr;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

import java.sql.SQLException;
import java.sql.ResultSet;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Set;
import java.util.HashSet;

import com.instalite.jokr.config.Config;

import com.instalite.jokr.utils.SerializablePair;
import com.instalite.jokr.mysql.DatabaseAccess;
import com.instalite.jokr.mysql.DatabaseAccess.ATTRIB_TYPE;
import com.instalite.jokr.Adsorption;

import scala.Tuple2;

public class SocialNetworkStorage {
    private static final Logger logger = LogManager.getLogger(SocialNetworkStorage.class);

    ////////////// For FollowersOfFollowersStreams //////////////

    /**
     * Create the followers table on mysql. If it already exists, do nothing.
     *
     * @param connection DatabaseAccess: The connection to the database
     * @throws SQLException If the table creation fails
     */
    public static void createFollowersTable(final DatabaseAccess access) throws Exception {
        try {
            // TODO
            List<String> columns = new ArrayList<>();
            columns.add("followed");
            columns.add("follower");

            Map<String, ATTRIB_TYPE> types = new HashMap<>();
            types.put("followed", ATTRIB_TYPE.STR);
            types.put("follower", ATTRIB_TYPE.STR);

            Set<String> keys = new HashSet<>();
            keys.add("followed");
            keys.add("follower");
            System.out.println("calling access.createTable('followers', columns, types, keys) in SocialNetworkStorage.createFollowersTable()");
            access.createTable("followers", columns, types, keys);

        } catch (Exception e) {
            System.err.println("Error creating followers table: " + e.getMessage());
            throw e;
        }
    }

    /**
     * Populate the followers table.
     * (1) Actors should follow directors of the movies they worked for.
     * (2) Actors should follow other actors who worked with them in the same movie.
     *
     * @param connection DatabaseAccess: The connection to the database
     * @throws SQLException If the table creation fails
     */
    public static void populateFollowersTable(final DatabaseAccess access) throws SQLException {
        try {
            //actor -> director
            String queryStatement1 = "SELECT DISTINCT n1.nconst as followed, n2.nconst as follower "
            + "FROM names n1 JOIN principals p1 ON n1.nconst = p1.nconst "
            + "JOIN principals p2 ON p1.tconst = p2.tconst "
            + "JOIN names n2 ON p2.nconst = n2.nconst "
            + "WHERE p1.category = 'director' AND p2.category = 'actor' AND n1.nconst <> n2.nconst "
            + "GROUP BY n1.nconst, n2.nconst;";

            //actor -> actor
            String queryStatement2 = "SELECT DISTINCT n1.nconst as followed, n2.nconst as follower "
            + "FROM names n1 JOIN principals p1 ON n1.nconst = p1.nconst "
            + "JOIN principals p2 ON p1.tconst = p2.tconst "
            + "JOIN names n2 ON p2.nconst = n2.nconst "
            + "WHERE p1.category = 'actor' AND p2.category = 'actor' AND n1.nconst <> n2.nconst "
            + "GROUP BY n1.nconst, n2.nconst;";
            
            System.out.println("\nqueryStatement1 QUERY BELOW: -------------------------------------");
            System.out.println(queryStatement1);

            System.out.println("\nqueryStatement2 QUERY BELOW: -------------------------------------");
            System.out.println(queryStatement2);
            ResultSet actorDirectors = access.executeSqlQuery(queryStatement1);
            ResultSet actorActors = access.executeSqlQuery(queryStatement2);

            String insertStatement1 = "INSERT INTO followers (followed, follower) VALUES (?, ?)";
            String insertStatement2 = "INSERT IGNORE INTO followers (followed, follower) VALUES (?, ?)";

            DatabaseAccess.Updater insertUpdater1 = access.getUpdater(insertStatement1);
            DatabaseAccess.Updater insertUpdater2 = access.getUpdater(insertStatement2);
            //first insertion
            System.out.println("actor -> director --------------------------");
            int iteration = 0;
            while (actorDirectors.next()) {
                String followed = actorDirectors.getString("followed");
                String follower = actorDirectors.getString("follower");
                //System.out.println(follower + "->" + followed + " iteration: " + iteration);
                String insertStatement = "INSERT INTO followers (followed, follower) VALUES ('" 
                    + followed + "', '"
                    + follower + "');";
                access.executeSqlCommand(insertStatement);

               // System.out.println("insertStatement:\n" + insertStatement + "\n");
                iteration++;
                // insertUpdater1.setString(1, followed);
                // insertUpdater1.setString(2, follower);
                // insertUpdater1.addToBatch();
            }
            System.out.println("actorDirector insertions: " + iteration);
            // insertUpdater1.executeBatch();
            // insertUpdater1.close();

            //second insertion
            System.out.println("actor -> actor --------------------------");
            iteration = 0;
            while (actorActors.next()) {
                String followed = actorActors.getString("followed");
                String follower = actorActors.getString("follower");
            //    // System.out.println(follower + "->" + followed);
                access.executeSqlCommand(
                    "INSERT IGNORE INTO followers (followed, follower) VALUES ('" 
                    + followed + "', '"
                    + follower + "');"
                    );
                // insertUpdater2.setString(1, followed);
                // insertUpdater2.setString(2, follower);
                // insertUpdater2.addToBatch();
                iteration++;
            }
            System.out.println("actorActors insertions: " + iteration);
            // insertUpdater2.executeBatch();
            // insertUpdater2.close();
            
        } catch (SQLException e) {
            System.err.println("Error loading followers table: " + e.getMessage());
            throw e;
        }
    }

    /**
     * Fetch the social network from mysql using a JDBC connection, as (followed, follower) 
     * edges
     *
     * @return JavaPairRDD: Serializable Pairs of (A, B), where A and B are also serializable pairs
     * The (A,B) pair represents an edge in the graph. The left element of A is what type of node it is
     * "user", "hashtag", or "post". The right element is the id of the user, hashtag, or post.
     * Same applies to B.
     *
     */
    public static List<SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>>> loadData(final DatabaseAccess connection) {
        try {
            logger.info("Loading social network from JDBC");
            // TODO: After connecting successfully, use SQL queries to get the first Config.FIRST_N_ROWS
            // rows of the friends table you created.

            // select the correct database first
            // String selectDatabaseCommand = "USE `instalite-1`;";
            // connection.executeSqlCommand(selectDatabaseCommand);

            //friends query
            String friendQuery = "SELECT user_id_1 AS u1, user_id_2 AS u2 FROM friends ORDER BY u1, u2 "
            + "LIMIT " + Config.FIRST_N_ROWS + ";";
            ResultSet friends = connection.executeSqlQuery(friendQuery);

            String userHashtagQuery = "SELECT user_id AS u, hashtag_id AS h FROM user_hashtags ORDER BY u, h "
            + "LIMIT " + Config.FIRST_N_ROWS + ";";
            ResultSet userHashtags = connection.executeSqlQuery(userHashtagQuery);

            String postHashtagQuery = "SELECT post_id AS p, hashtag_id AS h FROM post_hashtags ORDER BY p, h "
            + "LIMIT " + Config.FIRST_N_ROWS + ";";
            ResultSet postHashtags = connection.executeSqlQuery(postHashtagQuery);

            String userPostQuery = "SELECT user_id AS u, post_id AS p FROM posts ORDER BY u, p "
            + "LIMIT " + Config.FIRST_N_ROWS + ";";
            ResultSet userPosts = connection.executeSqlQuery(userPostQuery);

            // Create a list to store result sets as SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>> elements
            // see return type annotation for more explanation
            List<SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>> resultList = new ArrayList<>();
            
            
            System.out.println("creating pairs for friends");
            while (friends.next()) {
                Integer user1Id = friends.getInt("u1");
                Integer user2Id = friends.getInt("u2");

                SerializablePair<String, Integer> user1 = new SerializablePair<String,Integer>("User", user1Id);
                SerializablePair<String, Integer> user2 = new SerializablePair<String,Integer>("User", user2Id);
                
                //two edges for each friend connection (bidirectional)
                SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>> pair1 
                = new SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>(user1, user2);

                SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>> pair2
                = new SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>(user2, user1);
                
                resultList.add(pair1);
                resultList.add(pair2);
            }

            System.out.println("creating pairs for user hashtags");
            while (userHashtags.next()) {
                Integer userId = userHashtags.getInt("u");
                Integer hashtagId = userHashtags.getInt("h");

                SerializablePair<String, Integer> user = new SerializablePair<String,Integer>("User", userId);
                SerializablePair<String, Integer> hashtag = new SerializablePair<String,Integer>("Hashtag", hashtagId);

                //two edges for each user hashtag connection (bidirectional)
                SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>> pair1 
                = new SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>(user, hashtag);

                SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>> pair2
                = new SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>(hashtag, user);
                
                resultList.add(pair1);
                resultList.add(pair2);
            }
            
            System.out.println("creating pairs for post hashtags");
            while (postHashtags.next()) {
                Integer postId = postHashtags.getInt("p");
                Integer hashtagId = postHashtags.getInt("h");

                SerializablePair<String, Integer> post = new SerializablePair<String,Integer>("Post", postId);
                SerializablePair<String, Integer> hashtag = new SerializablePair<String,Integer>("Hashtag", hashtagId);

                //two edges for each post hashtag connection (bidirectional)
                SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>> pair1 
                = new SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>(post, hashtag);

                SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>> pair2
                = new SerializablePair<SerializablePair<String, Integer>,SerializablePair<String, Integer>>(hashtag, post);
                
                resultList.add(pair1);
                resultList.add(pair2);
            }

            System.out.println("creating pairs for user posts");
            while (userPosts.next()) {
                Integer userId = userPosts.getInt("u");
                Integer postId = userPosts.getInt("p");

                SerializablePair<String, Integer> user = new SerializablePair<String, Integer>("User", userId);
                SerializablePair<String, Integer> post = new SerializablePair<String, Integer>("Post", postId);

                //two edges for each user post connection (bidirectional)
                SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>> pair1
                = new SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>>(user, post);

                SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>> pair2
                = new SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>>(post, user);

                resultList.add(pair1);
                resultList.add(pair2);
            }

            System.out.println("Result list size for loadFollowers " + resultList.size());
            logger.debug("Result list size: " + resultList.size());
            return resultList;
        } catch (Exception e) {
            logger.error("SQL error occurred: " + e.getMessage(), e);
        
            return null;
        }
    }

    public static void populateRecommendations(
        List<Tuple2<Tuple2<String, Integer>, Map<Integer, Float>>> collectedRecommendations, 
        final DatabaseAccess connection
        ) throws SQLException {
            System.out.println("RECOMMENDATIONS ----------------------------");
            System.out.println("recommendationsMap.size() = " + collectedRecommendations.size());

            try {
            //mapping of user id to map of other user/post/hashtag ids and recommendation strength
            Map<Integer, Map<Integer, Float>> userUserRecommendations = new HashMap<>();
            Map<Integer, Map<Integer, Float>> userPostRecommendations = new HashMap<>();
            Map<Integer, Map<Integer, Float>> userHashtagRecommendations = new HashMap<>();

            //delete from recommendation tables first
            connection.executeSqlCommand("DELETE FROM user_recommendations");
            connection.executeSqlCommand("DELETE FROM post_recommendations");
            connection.executeSqlCommand("DELETE FROM hashtag_recommendations");

            //iterate through all nodes with labels on them
            for (Tuple2<Tuple2<String, Integer>, Map<Integer, Float>> labelNode : collectedRecommendations) {
                Tuple2<String, Integer> node = labelNode._1();
                String nodeType = node._1();
                int nodeId = node._2();

                Map<Integer, Float> labelsMap = labelNode._2();

                //populate recommendation maps above
                for (Map.Entry<Integer, Float> userLabel : labelsMap.entrySet()) {
                    //user being recommended
                    int userId = userLabel.getKey();
                    float adsorptionWeight = userLabel.getValue();

                    switch (nodeType) {
                        case "User":
                            //skip if node id and user id are the same (user can not be recommended to themself)
                            if (nodeId == userId) {
                                continue;
                            }
                            if (!userUserRecommendations.containsKey(userId)) {
                                userUserRecommendations.put(userId, new HashMap<>());
                            }

                            userUserRecommendations.get(userId).put(nodeId, adsorptionWeight);
                            break;
                        case "Post":
                            if (!userPostRecommendations.containsKey(userId)) {
                                userPostRecommendations.put(userId, new HashMap<>());
                            }
                            
                            userPostRecommendations.get(userId).put(nodeId, adsorptionWeight);
                            break;
                        case "Hashtag":
                            if (!userHashtagRecommendations.containsKey(userId)) {
                                userHashtagRecommendations.put(userId, new HashMap<>());
                            }
                            
                            userHashtagRecommendations.get(userId).put(nodeId, adsorptionWeight);
                            break;
                        default:
                            break;
                    }
                }
            }

            //normalize adsorption-derived weights

            //for userUserRecommendations
            for (Map.Entry<Integer, Map<Integer, Float>> userUserEntry : userUserRecommendations.entrySet()) {
                Map<Integer, Float> userRecommendations = userUserEntry.getValue();

                Float totalAdsorptionWeight = 0f;
                for (Float weight : userRecommendations.values()) {
                    totalAdsorptionWeight += weight;
                }

                Float normalizeFactor = (totalAdsorptionWeight <= 0) ? 0f : 1f / totalAdsorptionWeight;

                userRecommendations.replaceAll((k, v) -> v *= normalizeFactor);
            } 

            for (Map.Entry<Integer, Map<Integer, Float>> userPostEntry : userPostRecommendations.entrySet()) {
                Map<Integer, Float> postRecommendations = userPostEntry.getValue();

                Float totalAdsorptionWeight = 0f;
                for (Float weight : postRecommendations.values()) {
                    totalAdsorptionWeight += weight;
                }

                Float normalizeFactor = (totalAdsorptionWeight <= 0) ? 0f : 1f / totalAdsorptionWeight;

                postRecommendations.replaceAll((k, v) -> v *= normalizeFactor);
            } 

            for (Map.Entry<Integer, Map<Integer, Float>> userHashtagEntry : userHashtagRecommendations.entrySet()) {
                Map<Integer, Float> hashtagRecommendations = userHashtagEntry.getValue();

                Float totalAdsorptionWeight = 0f;
                for (Float weight : hashtagRecommendations.values()) {
                    totalAdsorptionWeight += weight;
                }

                Float normalizeFactor = (totalAdsorptionWeight <= 0) ? 0f : 1f / totalAdsorptionWeight;

                hashtagRecommendations.replaceAll((k, v) -> v *= normalizeFactor);
            } 
            System.out.println("\n\n\n");

            System.out.println(userUserRecommendations.size() + " userUser recommendations.");
            System.out.println(userPostRecommendations.size() + " userPost recommendations.");
            System.out.println(userHashtagRecommendations.size() + " userHashtag recommendations.");

            System.out.println("\n\n\n");

            //insert user recommendations into database
            String userRecommendationStatement 
            = "INSERT IGNORE INTO user_recommendations (user_id, recommended_user_id, strength) VALUES (?, ?, ?)";

            String postRecommendationStatement 
            = "INSERT IGNORE INTO post_recommendations (user_id, post_id, weight) VALUES (?, ?, ?)";

            String hashtagRecommendationStatement 
            = "INSERT IGNORE INTO hashtag_recommendations (user_id, hashtag_id, strength) VALUES (?, ?, ?)";

            DatabaseAccess.Updater userRecommendationUpdater = connection.getUpdater(userRecommendationStatement);
            DatabaseAccess.Updater postRecommendationUpdater = connection.getUpdater(postRecommendationStatement);
            DatabaseAccess.Updater hashtagRecommendationUpdater = connection.getUpdater(hashtagRecommendationStatement);

            for (Map.Entry<Integer, Map<Integer, Float>> userUserEntry : userUserRecommendations.entrySet()) {
                int userId = userUserEntry.getKey();
                Map<Integer, Float> userRecommendations = userUserEntry.getValue();
                for (Map.Entry<Integer, Float> recommendedUser : userRecommendations.entrySet()) {
                    int recommendedUserId = recommendedUser.getKey();
                    Float recommendationWeight = recommendedUser.getValue();
                    try {
                        userRecommendationUpdater.setInt(1, userId);
                        userRecommendationUpdater.setInt(2, recommendedUserId);
                        userRecommendationUpdater.setFloat(3, recommendationWeight);
                        userRecommendationUpdater.addToBatch();
                    } catch (Exception e) {
                        continue; //skip for nonexistent nm
                    }

                }
            }

            for (Map.Entry<Integer, Map<Integer, Float>> userPostEntry : userPostRecommendations.entrySet()) {
                int userId = userPostEntry.getKey();
                Map<Integer, Float> postRecommendations = userPostEntry.getValue();
                for (Map.Entry<Integer, Float> recommendedPost : postRecommendations.entrySet()) {
                    int recommendedPostId = recommendedPost.getKey();
                    Float recommendationWeight = recommendedPost.getValue();
                    try {
                        postRecommendationUpdater.setInt(1, userId);
                        postRecommendationUpdater.setInt(2, recommendedPostId);
                        postRecommendationUpdater.setFloat(3, recommendationWeight);
                        postRecommendationUpdater.addToBatch();
                    } catch (Exception e) {
                        continue; //skip for nonexistent nm
                    }

                }
            }

            for (Map.Entry<Integer, Map<Integer, Float>> userHashtagEntry : userHashtagRecommendations.entrySet()) {
                int userId = userHashtagEntry.getKey();
                Map<Integer, Float> hashtagRecommendations = userHashtagEntry.getValue();
                for (Map.Entry<Integer, Float> recommendedHashtag : hashtagRecommendations.entrySet()) {
                    int recommendedHashtagId = recommendedHashtag.getKey();
                    Float recommendationWeight = recommendedHashtag.getValue();
                    try {
                        hashtagRecommendationUpdater.setInt(1, userId);
                        hashtagRecommendationUpdater.setInt(2, recommendedHashtagId);
                        hashtagRecommendationUpdater.setFloat(3, recommendationWeight);
                        hashtagRecommendationUpdater.addToBatch();
                    } catch (Exception e) {
                        continue; //skip for nonexistent nm
                    }

                }
            }

            userRecommendationUpdater.executeBatch();
            postRecommendationUpdater.executeBatch();
            hashtagRecommendationUpdater.executeBatch();
        } catch (Exception e) {
            System.out.println("Error sending recommendations to database: " + e.getMessage());
            logger.error("Error sending recommendations to database: " + e.getMessage(), e);
        }
    }



    /**
     * Create the recommendations table if it does not exist
     *
     * @param connection DatabaseAccess: The connection to the database
     * @throws SQLException If the table creation fails
     */
    public static void createRecommendationsTable1(final DatabaseAccess connection) throws SQLException {
        try {
            // TODO
            List<String> columns = new ArrayList<>();
            columns.add("person");
            columns.add("recommendation");
            columns.add("strength");

            Map<String, ATTRIB_TYPE> types = new HashMap<>();
            types.put("person", ATTRIB_TYPE.STR);
            types.put("recommendation", ATTRIB_TYPE.STR);
            types.put("strength", ATTRIB_TYPE.NUM);

            Set<String> keys = new HashSet<>();
            keys.add("person");
            keys.add("recommendation");

            connection.createTable("recommendations", columns, types, keys);
        } catch (Exception e) {
            logger.error("Error creating recommendations table: " + e.getMessage());
            throw e;
        }
    }

    /**
     * Populate the recommendations table with the recommendations and strengths computed in the
     * `friendOfAFriendRecommendations` method.
     *
     * @param recommendationsMap Map<String, Map < String, Integer>>: (person: String, (recommended: String, strength: Integer))
     *                           The map of recommendations and strengths
     * @param connection         DatabaseAccess: The connection to the database
     * @throws SQLException If the table creation fails
     */
    public static void populateRecommendations1(Map<String, Map<String, Integer>> recommendationsMap,
                    final DatabaseAccess connection) throws SQLException {
                        System.out.println("RECOMMENDATIONS ----------------------------");
                        System.out.println("recommendationsMap.size() = " + recommendationsMap.size());
        // TODO
        // Use PreparedStatement (via DatabaseAccess.Updater) to safely insert values into the database
        
        //first delete all records in recommendations table
        connection.executeSqlCommand("DELETE FROM recommendations");

        String preparedStatement = "INSERT INTO recommendations (person, recommendation, strength) "
        + "VALUES (?, ?, ?)";
        
        DatabaseAccess.Updater updater = connection.getUpdater(preparedStatement);
        int counter = 0;
        try {
        for (Map.Entry<String, Map<String, Integer>> entry : recommendationsMap.entrySet()) {
            String person = entry.getKey();
            for (Map.Entry<String, Integer> followedOfFollowed : entry.getValue().entrySet()) {
                String recommendation = followedOfFollowed.getKey();
               // System.out.println(recommendation);
                int strength = followedOfFollowed.getValue();
                if (strength <= 0) {
                    continue;
                }
              // System.out.println(person + "->" + recommendation + ": " + strength + ", " + counter);
               //optimize later
               ResultSet checkRecommendationExists 
               = connection.executeSqlQuery("SELECT 1 FROM names WHERE nconst = '" + recommendation + "'");
               if (checkRecommendationExists.next()) {
                    updater.setString(1, person);
                    updater.setString(2, recommendation);
                    updater.setInt(3, strength);
                    updater.addToBatch();
                    counter++;
               }
            }
        }
        System.out.println("recommendation insertions: " + counter);
        updater.executeBatch();
        } catch (Exception e) {
           System.out.println(e); //skip for nonexistent nm
        }
    }



    ////////////// For FollowersOfFollowersSpark //////////////

    public static void createRecommendationsTable2(final DatabaseAccess access) throws Exception {
        try {
            // TODO
            List<String> columns = new ArrayList<>();
            columns.add("person");
            columns.add("recommendation");
            columns.add("strength");

            Map<String, ATTRIB_TYPE> types = new HashMap<>();
            types.put("person", ATTRIB_TYPE.STR);
            types.put("recommendation", ATTRIB_TYPE.STR);
            types.put("strength", ATTRIB_TYPE.NUM);

            Set<String> keys = new HashSet<>();
            keys.add("person");
            keys.add("recommendation");

            access.createTable("recommendations", columns, types, keys);

             //add foreign key constraints
            //  StringBuilder addForeignKeysQueryCommand = new StringBuilder();
            //  addForeignKeysQueryCommand.append("ALTER TABLE recommendations ");
            //  addForeignKeysQueryCommand.append("ADD FOREIGN KEY (person) REFERENCES names(nconst), ");
            //  addForeignKeysQueryCommand.append("ADD FOREIGN KEY (recommendation) REFERENCES names(nconst);");
            // access.executeSqlCommand(addForeignKeysQueryCommand.toString());
        } catch (Exception e) {
            logger.error("Error creating recommendations table: " + e.getMessage());
            throw e;
        }
	}

        /**
     * Send recommendation results back to the database
     *
     * @param recommendations List: (followed: String, follower: String)
     *                        The list of recommendations to send back to the database
     */
    public static void populateRecommendations2(
        List<Tuple2<Tuple2<String, String>, Integer>> recommendations,
        final DatabaseAccess connection) {
        try {
            // TODO: Write your recommendations data back to imdbdatabase.

            //first delete all records in recommendations table
            connection.executeSqlCommand("DELETE FROM recommendations");

            String preparedStatement = "INSERT INTO recommendations (person, recommendation, strength) "
            + "VALUE (?, ?, ?)";
            
            DatabaseAccess.Updater updater = connection.getUpdater(preparedStatement);

            for (Tuple2<Tuple2<String, String>, Integer> followerOfFollowerRecommendation : recommendations) {
                String person = followerOfFollowerRecommendation._1()._1();
                String recommendation = followerOfFollowerRecommendation._1()._2();
                int strength = followerOfFollowerRecommendation._2();
                try {
                    updater.setString(1, person);
                    updater.setString(2, recommendation);
                    updater.setInt(3, strength);
                    updater.addToBatch();
                } catch (Exception e) {
                    continue; //skip for nonexistent nm
                }
            }
            updater.executeBatch();

            logger.info("TODO: send recommendations to database!");
            // Use PreparedStatement (via DatabaseAccess.Updater) to safely insert values into the database
        } catch (Exception e) {
            logger.error("Error sending recommendations to database: " + e.getMessage(), e);
        }
    }


}
