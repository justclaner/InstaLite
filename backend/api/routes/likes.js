import express from "express";
import { get_db_connection } from '../models/rdbms.js';
import { getNumLikesPost, likePost, unlikePost, checkUserLiked } from "../models/queries/likes.js";
import { getPostById } from "../models/queries/posts.js";
import { getUserById } from "../models/queries/users.js";
import { ensureAuth } from "../middlewares/auth.js";

const db = get_db_connection();
const router = express.Router();

//gets number of likes based on post
router.get("/count/:postId", async (req, res) => {
    let { postId } = req.params;
    if (!postId) {
        return res.status(400).json({
            success: false,
            message: "postId is a required field!"
        });
    }

    postId = parseFloat(postId);
    if (!Number.isInteger(postId)) {
        return res.status(400).json({
            success: false,
            message: "postId must be an integer!"
        });
    }

    try {
        await db.connect();

        const postExists = await getPostById(postId);
        if (!postExists) {
            return res.status(404).json({
                success: false,
                message: `Post with id ${postId} does not exist!`
            });
        }

        const likes = await getNumLikesPost(postId);



        return res.status(200).json({
            success: true,
            likes: likes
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

router.get("/liked/:userId/:postId", async (req, res) => {
    let { userId, postId } = req.params;

    userId = parseFloat(userId);
    postId = parseFloat(postId);

    if (!Number.isInteger(userId) || !Number.isInteger(postId)) {
        return res.status(400).json({
            success: false,
            message: `userId and postId must be integers!`
        });
    }
    try {
        const result = await checkUserLiked(userId, postId);
        return res.status(200).json({
            success: true,
            result: result
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
})

//likes a post
router.post("/like", async (req, res) => {
    const { postId, userId } = req.body;
    if (!postId || !userId) {
        return res.status(400).json({
            success: false,
            message: "postId and userId are required fields!"
        });
    }

    if (!Number.isInteger(postId) || !Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "postId and userId must be integers!"
        })
    }
    try {
        await db.connect();

        const postExists = await getPostById(postId);
        if (!postExists) {
            return res.status(404).json({
                success: false,
                message: `Post with id ${postId} does not exist!`
            });
        }

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        const likedPost = await likePost(postId, userId);
        if (likedPost.error && likedPost.error.length > 0) {
            return res.status(200).json({
                success: false,
                message: `Post with post_id ${postId} has already been liked by user with user_id ${userId}`,
                result: likedPost
            });
        }



        return res.status(200).json({
            success: true,
            message: `Post with post_id ${postId} has been successfully liked by user with user_id ${userId}`,
            result: likedPost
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

//unlikes a post
router.post("/unlike", async (req, res) => {
    const { postId, userId } = req.body;
    if (!postId || !userId) {
        return res.status(400).json({
            success: false,
            message: "postId and userId are required fields!"
        });
    }

    if (!Number.isInteger(postId) || !Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "postId and userId must be integers!"
        })
    }
    try {
        await db.connect();

        const postExists = await getPostById(postId);
        if (!postExists) {
            return res.status(404).json({
                success: false,
                message: `Post with id ${postId} does not exist!`
            });
        }

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        const unlikedPost = await unlikePost(postId, userId);



        return res.status(200).json({
            success: true,
            message: `Post with post_id ${postId} has been successfully unliked by user with user_id ${userId} (if the user ever liked it)`,
            result: unlikedPost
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