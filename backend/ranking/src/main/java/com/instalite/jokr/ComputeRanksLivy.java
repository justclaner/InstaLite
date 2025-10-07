package com.instalite.jokr;

import java.io.File;
import java.io.FileOutputStream;
import java.io.FileWriter;
import java.io.IOException;
import java.io.PrintStream;
import java.net.URISyntaxException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import com.instalite.jokr.utils.FlexibleLogger;

import com.instalite.jokr.spark.SparkJob;
import com.instalite.jokr.Adsorption;
import com.instalite.jokr.utils.SerializablePair;

import com.instalite.jokr.config.Config;
import com.instalite.jokr.config.ConfigSingleton;

/**
 * The `ComputeRanksLivy` class is responsible for running a social network ranking job using Apache Livy.
 * It takes command line arguments to configure the job parameters and performs the following tasks:
 * 1. Runs a SocialRankJob with backlinks set to true and writes the output to a file named "socialrank-livy-backlinks.csv".
 * 2. Runs a SocialRankJob with backlinks set to false and writes the output to a file named "socialrank-livy-nobacklinks.csv".
 * 3. Compares the top-10 results from both runs and writes the comparison to a file named "socialrank-livy-results.txt".
 * <p>
 * The class uses the Apache Livy library to submit and execute the jobs on a Livy server.
 * It also uses the SparkJob class to run the SocialRankJob and obtain the results.
 * <p>
 * To run the job, the `LIVY_HOST` environment variable must be set. If not set, the program will exit with an error message.
 */
public class ComputeRanksLivy {
    static Logger logger = LogManager.getLogger(ComputeRanksLivy.class);

    /**
     * Call Livy while requesting only 10 rows, with various config options as parameters
     */
    public static List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> callLivy(String livy, FlexibleLogger logger, Config config) throws IOException, URISyntaxException, InterruptedException, ExecutionException {
        Adsorption job = new Adsorption(logger, config, false, false);
        System.out.println("Adsorption successfully created ComputeRanksLivy:49");

        return SparkJob.runJob(livy, job);
    }

    public static void main(String[] args)
            throws IOException, URISyntaxException, InterruptedException, ExecutionException {
        boolean debug = false;

        Config config = ConfigSingleton.getInstance();

        // Check so we'll fatally exit if the environment isn't set
        if (config.LIVY_HOST == null) {
            logger.error("LIVY_HOST not set -- update your .env and run source .env");
            System.exit(-1);
        }

        // // Process command line arguments if given
        // if (args.length == 1) {
        //     d_max = Double.parseDouble(args[0]);
        //     i_max = 25;
        //     debug = false;
        // } else if (args.length == 2) {
        //     d_max = Double.parseDouble(args[0]);
        //     i_max = Integer.parseInt(args[1]);
        //     debug = false;
        // } else if (args.length == 3) {
        //     d_max = Double.parseDouble(args[0]);
        //     i_max = Integer.parseInt(args[1]);
        //     debug = true;
        // } else {
        //     d_max = 30;
        //     i_max = 25;
        //     debug = false;
        // }

        String livy = SparkJob.getLivyUrl(args);
        FlexibleLogger logger = new FlexibleLogger(LogManager.getLogger(ComputeRanksLivy.class), false, debug);
        System.out.println("Set up logger");
        System.out.println("now calling adsorption");

        List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> recommendationsResult = callLivy(livy, logger, config);
        System.out.println("recommendationsResult");
        System.out.println(recommendationsResult);

        List<SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>>> test = new ArrayList<>();
        SerializablePair<String, Integer> pair = new SerializablePair<String,Integer>("hi", 3);
        SerializablePair<SerializablePair<String, Integer>, Map<Integer, Float>> outerPair 
        = new SerializablePair<SerializablePair<String,Integer>,Map<Integer,Float>>(pair,new HashMap<>());
        test.add(outerPair);

        System.out.println(test);

        if (recommendationsResult != null) {
            System.out.println(recommendationsResult.size() + " total recommendations!");
        } else {
            System.out.println("null recommendations");
        }

        // List<SerializablePair<String, Double>> backlinksResult = callLivy(livy, logger, config);
        // System.out.println("With backlinks: " + backlinksResult);
        // try (PrintStream out = new PrintStream(new FileOutputStream("socialrank-livy-backlinks.csv"))) {
        //     for (SerializablePair<String, Double> item : backlinksResult) {
        //         out.println(item.getLeft() + "," + item.getRight());
        //     }
        // } catch (Exception e) {
        //     logger.error("Error writing to file: " + e.getMessage());
        // }


        // TODO: Add a second call to Apache Livy to run a SocialRankJob with the
        // back-links set to false. Write the output to a file named
        // "socialrank-livy-nobacklinks.csv"

        // List<SerializablePair<String, Double>> noBackLinksResult = callLivy(livy, logger, config);
        // System.out.println("Without backlinks: " + noBackLinksResult);
        // try (PrintStream out = new PrintStream(new FileOutputStream("socialrank-livy-nobacklinks.csv"))) {
        //     for (SerializablePair<String, Double> item : noBackLinksResult) {
        //         out.println(item.getLeft() + "," + item.getRight());
        //     }
        // } catch (Exception e) {
        //     logger.error("Error writing to file: " + e.getMessage());
        // }

        // logger.info("*** Finished social network ranking! ***");

    }

}
