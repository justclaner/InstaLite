package com.instalite.jokr;

import java.io.File;
import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;

// import javax.xml.crypto.Data;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.apache.livy.Job;
import org.apache.livy.JobContext;
import org.apache.livy.LivyClient;
import org.apache.livy.LivyClientBuilder;
import org.apache.spark.api.java.JavaRDD;
import org.apache.spark.api.java.JavaPairRDD;
import org.apache.spark.api.java.JavaSparkContext;
import org.apache.spark.sql.SparkSession;

import com.instalite.jokr.config.Config;
import com.instalite.jokr.config.ConfigSingleton;
import com.instalite.jokr.mysql.DatabaseAccess;
import com.instalite.jokr.mysql.DatabaseAccess.ATTRIB_TYPE;
import com.instalite.jokr.mysql.DatabaseSingleton;
import com.instalite.jokr.utils.FlexibleLogger;
import com.instalite.jokr.utils.SerializablePair;

import com.instalite.jokr.spark.SparkJob;
import com.instalite.jokr.spark.SparkConnector;
import scala.Tuple2;

public class Adsorption extends SparkJob<List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>>> {
    static Logger logger = LogManager.getLogger(Adsorption.class);

    /**
     * Connection to Apache Spark
     */
    SparkSession spark = null;
    JavaSparkContext context = null;
    DatabaseAccess connection = null;
    //final boolean useMock;

    /**
     * Default constructor
     */
    public Adsorption() {
        this(new FlexibleLogger(logger, true, false), new Config(), false, false);
    }


    //real constructor
    public Adsorption(FlexibleLogger logger, Config config, boolean isLocal, boolean debug) {
        super(logger, config, isLocal, debug);
        System.out.println("CONSTRUCTOR");
        // try {
        //     run(debug);
        // } catch (Exception e) {
        //     System.out.println(e);
        // }
    }

    // /**
    //  * Constructor that allows for mocking the database connection
    //  */
    // public Adsorption(boolean useMockConnection) {
    //     // Is this a mocked test?
    //     useMock = useMockConnection;
    //     if (useMockConnection) {
    //         System.setProperty("log4j.configurationFile", "log4j2-test.xml");
    //     } else {
    //         System.setProperty("file.encoding", "UTF-8");
    //     }
    // }

    /**
     * Initialize the database connection.  Also connect to Spark
     * unless mock connection flag is set.
     *
     * @throws InterruptedException User presses Ctrl-C
     */
    public void initialize() throws InterruptedException {
        logger.info("Connecting to Spark...");
        System.out.println("Connecting to Spark...");

        spark = SparkConnector.getSparkConnection(config); // TODO: enable after compile test
        context = SparkConnector.getSparkContext(config);
        try {
            logger.info("Connecting to SQL database...");
            System.out.println("Connecting to SQL database...");
            System.out.println("DEBUG: DATABASE_CONNECTION = " + ConfigSingleton.getInstance().DATABASE_CONNECTION);
            connection = DatabaseSingleton.getSingleton();
        } catch (Exception e) {
            logger.error("Error connecting to database: " + e.getMessage(), e);
            System.out.println("Error connecting to database");
            throw(e);
        }

        System.out.println("Connected to Apache Spark and MYSQL!");
        logger.debug("Connected to Apache Spark and MySQL!");
    }

    /**
     * Fetch the social network from mysql using a JDBC connection, and create an undirected weighted edge graph
     * (u, h) and (h, u) if user u has selected hashtag h as an interest
     * (h, p) and (p, h) if post p is associated with hashtag h
     * (u, p) and (p, u) if user u has liked post p
     * (u1, u2) and (u2, u1) if u1 and u2 are friends
     * 
     *
     * @return JavaPairRDD: (followed: String, follower: String) The social network
     */
    public JavaPairRDD<Tuple2<String, Integer>, Tuple2<String, Integer>> loadGraphRDD(DatabaseAccess connection) {
        //creates an RDD out of the input List
        List<SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>>> resultList = SocialNetworkStorage.loadData(connection);
        System.out.println("\n\n\nThe first resultList size is " + resultList.size() + "\n\n\n");
        if (resultList != null) {
            JavaRDD<SerializablePair<SerializablePair<String, Integer>, SerializablePair<String, Integer>>> data = context.parallelize(resultList);
            JavaPairRDD<Tuple2<String, Integer>, Tuple2<String, Integer>> data_pair 
            = data.mapToPair(pair -> new Tuple2<>(
                new Tuple2<>(pair.getLeft().getLeft(), pair.getLeft().getRight()), 
                new Tuple2<>(pair.getRight().getLeft(), pair.getRight().getRight())
                ));
            return data_pair;
        } else {
            logger.error("Result list is null or error occurred");
            // Return a default value if the method cannot return a valid result
            return context.emptyRDD().mapToPair(x -> new Tuple2<>(new Tuple2<>("", -1), new Tuple2<>("", -1)));
        }
    }

    /**
     * Adsorption Algorithm
     * 
     * Intitial edge weights:
     * For each hashtag node h, weights on outgoing (h, a) edges adjacent should be equal and add up to 1
     * For each outgoing edges from post p, they should be equal and sum to 1
     * For each user u's outgoing edges:
     *      (u,h) edges should be equal and usm up to 0.3
     *      (u,p) edges should equal and sum up to 0.4
     *      (u,u') edges should equal and sum up to 0.3
     *
     * @param network JavaPairRDD: (followed: String, follower: String) The social network
     * @return JavaPairRDD: ((person, recommendation), strength) The friend-of-a-friend recommendations
     */
    private JavaPairRDD<Tuple2<String, Integer>, Map<Integer, Float>> adsorption(
        JavaPairRDD<Tuple2<String, Integer>, Tuple2<String, Integer>> network
        ) {
        
        Map<Tuple2<String, Integer>, Tuple2<String, Integer>> networkMap = network.collectAsMap();
        System.out.println("\n\n\nNETWORK MAP:");
        System.out.println(networkMap);
        //compute neighboring maps
        System.out.println("\n\n\nStarting adsorption with " + network.count() + " edges in the network");

        network.foreach(tuple -> {
            Tuple2<String, Integer> node1 = tuple._1();
            Tuple2<String, Integer> node2 = tuple._2();
            System.out.println("Edge (" + node1._1() + ", " + node1._2() + ") -> (" + node2._1() + ", " + node2._2() + ")");
        });

        System.out.println("\n\n\n");

        Map<Integer, Set<Integer>> userUserMap = createNeighborMap(network, "User", "User");
        Map<Integer, Set<Integer>> userHashtagMap = createNeighborMap(network, "User", "Hashtag");
        Map<Integer, Set<Integer>> userPostMap = createNeighborMap(network, "User", "Post");

        Map<Tuple2<String, Integer>, Iterable<Tuple2<String, Integer>>> neighbors = network.mapToPair(edge -> {
            return new Tuple2<>(edge._1(), edge._2());
        }).groupByKey().collectAsMap();

        Map<Tuple2<String, Integer>, Set<Tuple2<String, Integer>>> neighborsMap = new HashMap<>();
        neighbors.forEach((k, v) -> {
            if (!neighborsMap.containsKey(k)) {
                neighborsMap.put(k, new HashSet<>());
            }
            Iterator<Tuple2<String, Integer>> iterator = v.iterator();
            while (iterator.hasNext()) {
                neighborsMap.get(k).add(iterator.next());
            }
        });

        //initialize all edge weights accordingly
        /*
         * JavaRDD will have this structure:
         * ( (A, B), C) )
         * 
         * (A, B) is an directional edge in the graph going from node A to B.
         * 
         * A and B are both nodes represented as tuples, with the left element indicating what type of node
         * it is as a String of "User", "Hashtag", or "Post". The right element is the corresponding id of
         * the user, hashtag, or post.
         * 
         * C is the directional edge weight of the edge (A, B), going from A to B.
         */
        JavaPairRDD<Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>>, Float> graph
        = network.mapToPair(edge -> {
            Tuple2<String, Integer> leftNode = edge._1();
            Tuple2<String, Integer> rightNode = edge._2();

            String leftType = leftNode._1();
            String rightType = rightNode._1();

            Float edgeWeight = -1f;

            //edit these values
            if (leftType.equals("Hashtag") || leftType.equals("Post")) {
                //sum up to 1.0
                //getOrDefault allows nodes of no neighbors to be skipped
                int neighborCount = neighborsMap.getOrDefault(leftNode, new HashSet<>()).size();
                if (neighborCount > 0) {
                    edgeWeight = 1f / (float) neighborCount;
                }
            } else if (leftType.equals("User")) {
                int userId = leftNode._2();
                int size = -1;
                switch (rightType) {
                    case "User":
                        size = userUserMap.getOrDefault(userId, new HashSet<>()).size();
                        if (size <= 0) {
                            break;
                        }
                        edgeWeight = 0.3f / (float) size;
                        break;
                    case "Hashtag":
                        size = userHashtagMap.getOrDefault(userId, new HashSet<>()).size();
                        if (size <= 0) {
                            break;
                        }
                        edgeWeight = 0.3f / (float) size;
                        break;
                    case "Post":
                        size = userPostMap.getOrDefault(userId, new HashSet<>()).size();
                        if (size <= 0) {
                            break;
                        }
                        edgeWeight = 0.4f / (float) size;
                        break;
                }
            } else {
                //invalid node types (impossible if handled correctly in SocialNetworkStorage)
                Tuple2<String, Integer> nullNode = new Tuple2<>("", -1);
                Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>> nullPair = new Tuple2<>(nullNode, nullNode);
                Tuple2<Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>>, Float> result = new Tuple2<>(nullPair, -1f);
                return result;
            }

            //tuple of the right node and the recomendation strength
            Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>> tuplePair = new Tuple2<>(leftNode, rightNode);

            Tuple2<Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>>, Float> outputEdge 
            = new Tuple2<>(tuplePair, edgeWeight);
            return outputEdge;
        });

        System.out.println("\n\n\nCreated a graph with " + graph.count() + " edges.");
        graph.foreach(tuple -> {
            Tuple2<String, Integer> node1 = tuple._1()._1();
            Tuple2<String, Integer> node2 = tuple._1()._2();
            System.out.println("(" + node1._1() + ", " + node1._2() + ") -> (" + node2._1() + ", " + node2._2() + ")");
        });
        System.out.println("\n\n\n");

        Map<Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>>, Float> graphMap = 
            graph.filter(pair -> pair._2() != -1f)  //filter to valid recommendations
            .collectAsMap();

        System.out.println("\n\n\nGRAPH MAP:");
        System.out.println(graphMap);
        System.out.println("\n\n\n");
        /*
         * Here, labels are structured as
         * (A, B)
         * Where A is the node storing information about node type and the corresponding id
         * and B is a mapping of all labels at the current node. We know all labels originated
         * from users, so distinguishing between label types is unnecessary. Thus, the Map is
         * a mapping from user ids to label weights
         */
        JavaPairRDD<Tuple2<String, Integer>, Map<Integer, Float>> labels 
        = network.filter(edge -> {
            return edge._1()._1().equals("User");
        })
        .reduceByKey((v1, v2) -> v1)
        .distinct()
        .mapToPair(pair -> {
            Map<Integer, Float> labelList = new HashMap<>();
            labelList.put(pair._1()._2(), 1f);  //initialize labels at users with weight 1
            return new Tuple2<>(pair._1(), labelList);
        });

        //call a spark action to force execution
        System.out.println("\n\n\n" + labels.count() + " users with " + graph.count() + " edges in the graph.\n\n\n");
        //set to 3 for debugging
        int maxIterations = 15;

        for (int i = 0; i < maxIterations; i++) {
            //get mapping of all nodes to labels on them
            Map<Tuple2<String, Integer>, Map<Integer, Float>> labelMap = labels.collectAsMap();
            Set<Tuple2<String, Integer>> labelNodes = labelMap.keySet();

            //initialize a new labels RDD as a Map
            Map<Tuple2<String, Integer>, Map<Integer, Float>> newLabels = new HashMap<>();

            //for each node with a label, propagate labels along edges
            for (Tuple2<String, Integer> labelNode : labelNodes) {
                Tuple2<String, Integer> nodeWithLabel = labelNode;

                //skip if the node with the label does not have any neighbors?!
                if (!neighborsMap.containsKey(nodeWithLabel)) {
                    continue;
                }

                //process each neighbor
                for (Tuple2<String, Integer> neighbor : neighborsMap.get(nodeWithLabel)) {
                    if (!newLabels.containsKey(neighbor)) {
                        newLabels.put(neighbor, new HashMap<>());
                    }
                    Map<Integer, Float> labelsOfNode = newLabels.get(neighbor);

                    //since neighbor comes from neighborsMap as a neighbor of nodeWithLabel and
                    //the edges are bidirectional, it is guaranteed that the edge
                    //(nodeWithLabel -> neighbor) exists as well as (neighbor -> nodeWithLabel)
                    processIncomingLabelsFromNodeType(
                        neighbor,
                        nodeWithLabel, 
                        graphMap,
                        labelMap, 
                        labelNodes, 
                        labelsOfNode
                    );
                }
            }

            //normalize label weights to sum to 1
            //for each node's list of labels
            for(Map<Integer, Float> labelsOfNode : newLabels.values()) {
                float weightSum = 0f;

                //for each label in this node's list of labels
                for (float weight : labelsOfNode.values()) {
                    weightSum += weight;
                }

                //set weights to zero in rare case
                float normalizedFactor = (weightSum <= 0f) ? 0f : 1f / weightSum;

                //replace all values with normalized values
                labelsOfNode.replaceAll((k, v) -> v * normalizedFactor);
            }

            //convert Map of new labels to a JavaPairRDD
            List<Tuple2<Tuple2<String, Integer>, Map<Integer, Float>>> newLabelsList = new ArrayList<>();
            for (Map.Entry<Tuple2<String, Integer>, Map<Integer, Float>> entry : newLabels.entrySet()) {
                newLabelsList.add(new Tuple2<Tuple2<String, Integer>, Map<Integer, Float>>(
                    entry.getKey(),
                    entry.getValue()
                ));
            }

            //update global labels PairRDD
            labels = context.parallelizePairs(newLabelsList);
            System.out.println("There are a total of " + labels.count() + " labels now after the " + i + "-th iteration.");
            //end of one adsorption iteration
        }
        Map<Tuple2<String, Integer>, Map<Integer, Float>> labelMap = labels.collectAsMap();
        System.out.println("\n\n\n");
        System.out.println("Final Labels");

        for (Map.Entry<Tuple2<String, Integer>, Map<Integer, Float>> entry : labelMap.entrySet()) {
            System.out.println(entry.getKey()._1() + " " + entry.getKey()._2() + " has " + entry.getValue().size() + " labels.");
        }

        System.out.println("\n\n\n");
        return labels;
    }

    private  Map<Integer, Set<Integer>> createNeighborMap(
        JavaPairRDD<Tuple2<String, Integer>, Tuple2<String, Integer>> network, 
        String nodeType1, 
        String nodeType2
        ) {
        Map<Integer, Iterable<Integer>> iteratorMap = network.filter(edge -> 
            edge._1()._1().equals(nodeType1) && edge._2()._1().equals(nodeType2)
        )
        .mapToPair(edge -> new Tuple2<>(edge._1()._2(), edge._2()._2()) )
        .groupByKey()
        .collectAsMap();
        Map<Integer, Set<Integer>> neighborMap = new HashMap<>();
        iteratorMap.forEach((k, v) -> {
            if (!neighborMap.containsKey(k)) {
                neighborMap.put(k, new HashSet<>());
            }
            Iterator<Integer> iterator = v.iterator();
            while (iterator.hasNext()) {
                neighborMap.get(k).add(iterator.next());
            }
        });
        return neighborMap;
    }

    /**
     * 
     * @param currentNode   node that the label is being propagated to
     * @param incomingNode  node that has the label
     * @param graphMap
     * @param labelMap
     * @param labelNodes
     * @param labelsOfNode
     */
    private void processIncomingLabelsFromNodeType(
        Tuple2<String, Integer> currentNode, 
        Tuple2<String, Integer> incomingNode,
        Map<Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>>, Float> graphMap, 
        Map<Tuple2<String, Integer>, Map<Integer, Float>> labelMap,
        Set<Tuple2<String, Integer>> labelNodes, 
        Map<Integer, Float> labelsOfNode
        ) { 
        if (!labelNodes.contains(incomingNode)) {
            //if incoming neighbor node does not have a label, skip this
            return;
        }

        Tuple2<Tuple2<String, Integer>, Tuple2<String, Integer>> edge = new Tuple2<>(incomingNode, currentNode);
        Float edgeWeight = graphMap.get(edge);

        //return in rare and impossible case that edge does not exist in the graph
        if (edgeWeight == null) {
            return;
        }

        //for each label that the incoming node has:
        for (Map.Entry<Integer, Float> entry : labelMap.get(incomingNode).entrySet()) {
            int labelId = entry.getKey();

            //fragment of label sent to user
            Float labelFragment = entry.getValue() * edgeWeight;
            labelsOfNode.put(labelId, labelsOfNode.getOrDefault(labelId, 0f) + labelFragment);
        }
    }

    // /**
    //  * Write the recommendations to a CSV file. Do not modify this method.
    //  *
    //  * @param recommendations List: (followed: String, follower: String)
    //  */
    // public void writeResultsCsv(List<Tuple2<Tuple2<String, String>, Integer>> recommendations) {
    //     // Create a new file to write the recommendations to
    //     File file = new File("recommendations_2.csv");
    //     try (PrintWriter writer = new PrintWriter(file)) {
    //         // Write the recommendations to the file
    //         for (Tuple2<Tuple2<String, String>, Integer> recommendation : recommendations) {
    //             writer.println(recommendation._1._1 + "," + recommendation._1._2 + "," + recommendation._2);
    //         }
    //     } catch (Exception e) {
    //         logger.error("Error writing recommendations to file: " + e.getMessage(), e);
    //     }
    // }

    /**
     * Main functionality in the program: read and process the social network. Do not modify this method.
          * @return 
          *
          * @throws IOException          File read, network, and other errors
          * @throws InterruptedException User presses Ctrl-C
          */
         public List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> run(boolean debug) throws IOException, InterruptedException {
        logger.info("Running");
        
        System.out.println("adsorption initialized");
        //Load the social network with users, hashtags, and posts
        JavaPairRDD<Tuple2<String, Integer>, Tuple2<String, Integer>> network = loadGraphRDD(connection);
        System.out.println("network loaded");
        //run the adsorption algorithm
        JavaPairRDD<Tuple2<String, Integer>, Map<Integer, Float>> recommendations = adsorption(network);

        // Collect results and send results back to database:
        if (recommendations == null) {
            logger.error("Recommendations are null");
            return null;
        }

        List<Tuple2<Tuple2<String, Integer>, Map<Integer, Float>>> collectedRecommendations = recommendations.collect();

        
        // List<Tuple2<Tuple2<String, String>, Integer>> collectedRecommendations = recommendations.collect();
        // writeResultsCsv(collectedRecommendations);
        System.out.println("Finished adsorption");
        System.out.println("collectedRecommendations size: " + collectedRecommendations.size());
        for (var rec : collectedRecommendations) {
            System.out.println(rec._1()._1() + " id=" + rec._1()._2() + " recommendations=" + rec._2().size());
        }
        try {
            // Populate it
            SocialNetworkStorage.populateRecommendations(collectedRecommendations, connection);
           // SocialNetworkStorage.populateRecommendations2(collectedRecommendations, connection);

            logger.info("*** Finished recommendations! ***");
        } catch (Exception e) {
            logger.error("Error sending recommendations to database: " + e.getMessage(), e);
        }

        List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> serializedRecommendations = new ArrayList<>();
    
        for (Tuple2<Tuple2<String, Integer>, Map<Integer, Float>> pair : collectedRecommendations) {
            SerializablePair<String, Integer> node = new SerializablePair<String,Integer>(pair._1()._1(), pair._1()._2());
            SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>> newPair
            = new SerializablePair<SerializablePair<String,Integer>,Map<Integer,Float>>(node, pair._2());
            serializedRecommendations.add(newPair);
        }

        return serializedRecommendations;
        // List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> test = new ArrayList<>();
        // SerializablePair<String, Integer> pair = new SerializablePair<String,Integer>("hi", 3);
        // SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>> outerPair 
        // = new SerializablePair<SerializablePair<String,Integer>,Map<Integer,Float>>(pair,new HashMap<>());
        // test.add(outerPair);
        // return test;
    }

    /**
     * Graceful shutdown
     */
    public void shutdown() {
        logger.info("Shutting down");

        if (spark != null) {
            spark.close();
        }
    }

    public static void main(String[] args) {
        final Adsorption fofs = new Adsorption(new FlexibleLogger(logger, true, false), new Config(), false, false);
        try {
            System.out.println("Attempting to run adsorption from main() method");
            System.out.println("Running adsorption initilization");
            fofs.initialize();
            fofs.run(false);
        } catch (final IOException ie) {
            logger.error("IO error occurred: " + ie.getMessage(), ie);
        } catch (final InterruptedException e) {
            logger.error("Interrupted: " + e.getMessage(), e);
        } finally {
            fofs.shutdown();
        }
    }

    // @Override
	// public List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> call(JobContext arg0) throws Exception {
    //     initialize();
	// 	return run(false);
	// }
}
