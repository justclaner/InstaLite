import express from "express";
import { get_db_connection } from '../models/rdbms.js';
import { addPostRecommendation, getPostRecommendations, deletePostRecommendation } from "../models/queries/recommendation.js";
import { getUserById } from "../models/queries/users.js";
import { getPostById } from "../models/queries/posts.js";
import { ensureAuth } from "../middlewares/auth.js";

const db = get_db_connection();
const router = express.Router();

router.get("/post/:userId", async (req, res) => {
    let { userId } = req.params;
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "userId is a required field!"
        });
    }

    userId = parseFloat(userId);

    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userId must be an integer"
        });
    }

    try {
        await db.connect();
        console.log("db connected");
        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        //TO-DO: check back for update on implementation of this; first index contains actual array of recommendations
        const postRecommendations = await getPostRecommendations(userId);
        console.log("retrieved recommendations");
        if (!postRecommendations) {
            return res.status(400).json({
                success: false,
                message: "An unknown error occurred."
            });
        }


        return res.status(200).json({
            success: true,
            post_recommendations: postRecommendations
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.get("/friends/:userId", async (req, res) => {
    let { userId } = req.params;
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "userId is a required field!"
        });
    }

    userId = parseFloat(userId);

    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userId must be an integer"
        });
    }

    try {
        await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        // const postRecommendations = await getPostRecommendations(userId);
        // if (!postRecommendations) {
        //     return res.status(400).json({
        //         success: false,
        //         message: "An unknown error occurred."
        //     });
        // }


        return res.status(200).json({
            success: true,
            // friend_recommendations: friendRecommendations
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.post("/post", async (req, res) => {
    const { userId, postId, weight } = req.body;
    if (!userId || !postId || !weight) {
        return res.status(400).json({
            success: false,
            message: "userId, postId, and weight are required fields!"
        });
    }

    //by default, number is a float in javascript (hopefully)
    if (typeof weight != "number") {
        return res.status(400).json({
            success: false,
            message: "weight must be a number (float)!"
        });
    }

    if (!Number.isInteger(userId) || !Number.isInteger(postId)) {
        return res.status(400).json({
            success: false,
            message: "userId and postId must be integers!"
        });
    }

    try {
        await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const postExists = await getPostById(postId);
        if (!postExists) {
            return res.status(404).json({
                success: false,
                message: `Post with id ${postId} does not exist!`
            });
        }

        const postRecommendation = await addPostRecommendation(userId, postId, weight);
        if (postRecommendation.error != null) {
            return res.status(400).json({
                success: false,
                message: "This post recommendation already exists!",
                result: postRecommendation
            });
        }


        return res.status(200).json({
            success: true,
            message: `Post recommendation with post id ${postId} recommended to user id ${userId} with weight ${weight} has been successfully created.`,
            result: postRecommendation
        });

    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.post("/friends", async (req, res) => {
    const { userId, recommendedUserId, weight } = req.body;
    if (!userId || !recommendedUserId || !weight) {
        return res.status(400).json({
            success: false,
            message: "userId, recommendedUserId, and weight are required fields!"
        });
    }

    //by default, number is a float in javascript (hopefully)
    if (typeof weight != "number") {
        return res.status(400).json({
            success: false,
            message: "weight must be a number (float)!"
        });
    }

    if (!Number.isInteger(userId) || !Number.isInteger(recommendedUserId)) {
        return res.status(400).json({
            success: false,
            message: "userId and recommendedUserId must be integers!"
        });
    }

    try {
        await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const recommendedUserExists = await getUserById(recommendedUserId);
        if (!recommendedUserExists) {
            return res.status(404).json({
                success: false,
                message: `Recommendeded user with id ${recommendedUserId} does not exist!`
            });
        }

        //TO-DO: add this later
        // const friendRecommendation = await addPostRecommendation(userId, recommendedUserId, weight);
        // if (friendRecommendation.error != null) {
        //     return res.status(400).json({
        //         success: false,
        //         message: "This post recommendation already exists!",
        //         result: friendRecommendation
        //     });
        // }


        return res.status(200).json({
            success: true,
            // message: `Post recommendation with post id ${recommendedUserId} recommended to user id 
            // ${userId} with weight ${weight} has been successfully created.`,
            // result: friendRecommendation
        });

    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.delete("/post", async (req, res) => {
    const { userId, postId } = req.body;
    if (!userId || !postId) {
        return res.status(400).json({
            success: false,
            message: "userId, postId, and weight are required fields!"
        });
    }

    if (!Number.isInteger(userId) || !Number.isInteger(postId)) {
        return res.status(400).json({
            success: false,
            message: "userId and postId must be integers!"
        });
    }

    try {
        await db.connect();

        const deleteRequest = await deletePostRecommendation(userId, postId);
        if (!deleteRequest) {
            return res.status(400).json({
                success: false,
                message: "An unknown error occurred."
            });
        }


        return res.status(200).json({
            success: true,
            message: `Post recommendation from post of id ${postId} to user of id ${userId} has been successfully deleted (if it existed).`
        });

    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

router.delete("/friends", async (req, res) => {
    const { userId, recommendedUserId } = req.body;
    if (!userId || !recommendedUserId) {
        return res.status(400).json({
            success: false,
            message: "userId, recommendedUserId, and weight are required fields!"
        });
    }

    if (!Number.isInteger(userId) || !Number.isInteger(recommendedUserId)) {
        return res.status(400).json({
            success: false,
            message: "userId and recommendedUserId must be integers!"
        });
    }

    try {
        await db.connect();

        //TO-DO: import actual function when implemented in databases branch
        // const deleteRequest = await deletePostRecommendation(userId, recommendedUserId);
        // if (!deleteRequest) {
        //     return res.status(400).json({
        //         success: false,
        //         message: "An unknown error occurred."
        //     });
        // }


        return res.status(200).json({
            success: true,
            // message: `Post recommendation from post of id ${recommendedUserId} to user of id ${userId} has been successfully deleted (if it existed).`
        });

    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

export default router;