package com.instalite.jokr;

import org.apache.livy.LivyClient;
import org.apache.livy.LivyClientBuilder;

import java.io.File;
import java.net.URI;
import java.nio.file.Paths;
import java.util.concurrent.Future;


/*
 *   1. uploads the user JAR to the cluster
 *   2. submits RankJob
 *   3. prints output
 */
public class LivyClient {

  public static void main(String[] args) throws Exception {
    if (args.length != 2) {
      System.err.println("Usage: java … MWEClient <livyURL> <userJar>");
      System.exit(1);
    }
    String livyUrl  = args[0];                      // http://<livy-ip>:8998
    File   userJar  = Paths.get(args[1]).toFile(); // target/adsorption-1.0-SNAPSHOT.jar

    LivyClient client = new LivyClientBuilder()
        .setURI(new URI(livyUrl))
        .setConf("session.kind", "spark")
        .build();

    try {
      System.out.println("Uploading user JAR...");
      client.uploadJar(userJar).get();

      System.out.println("Submitting RankJob...");
      Future<Integer> future = client.submit(new RankJob());
      System.out.println("Result = " + future.get());
    } finally {
      client.stop(true);
    }
  }
}