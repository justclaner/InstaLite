package com.instalite.jokr;

import com.instalite.jokr.spark.SparkJob;
import com.instalite.jokr.spark.SparkConnector;
import org.apache.spark.sql.SparkSession;
import com.instalite.jokr.config.Config;
import com.instalite.jokr.config.ConfigSingleton;
import com.instalite.jokr.utils.FlexibleLogger;
import org.apache.logging.log4j.LogManager;
import com.instalite.jokr.utils.SerializablePair;
import com.instalite.jokr.Adsorption;

import java.io.Serializable;
import java.util.List;
import java.util.Map;

/**
 * Runs Adsorption end-to-end 
 */
public class RankJob extends SparkJob<Integer> implements Serializable {

    private static final long serialVersionUID = 1L;

    public RankJob() {
        this(new FlexibleLogger(LogManager.getLogger(RankJob.class), true, false),
             null,
             false
        );
    }

    public RankJob(FlexibleLogger log, Config cfg, boolean debug) {
        super(log, cfg, /*isLocal*/ false, debug); 
    }

    @Override
    public Integer run(boolean debug) throws Exception {

        Adsorption ads = new Adsorption();
        ads.initialize();               // opens Spark + MySQL
        ads.run(false);          // runs the algorithm & writes to DB
        ads.shutdown();

        return 1 + 1;
    }
}