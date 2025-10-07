import express from "express";
import { get_db_connection } from '../models/rdbms.js';
import { getUserById } from "../models/queries/users.js";
import { getPostById, createPost } from "../models/queries/posts.js";
import { isValidString } from "../helper.js";
import { extractHashtags, linkHashtagsToPost } from "../models/queries/hashtags.js";
import { ensureAuth } from "../middlewares/auth.js";
import { produceFederatedPosts } from "../../kafka/producer.js";

const db = get_db_connection();
const router = express.Router();

//gets post by post id
router.get("/post/:postId", async (req, res) => {
    let { postId } = req.params;

    if (!postId) {
        return res.status(400).json({
            success: false,
            message: "postId is a required parameter!"
        });
    }

    postId = parseFloat(postId);

    if (!Number.isInteger(postId)) {
        return res.status(400).json({
            success: false,
            message: "postId must be an integer!"
        })
    }

    try {
        await db.connect();

        const post = await getPostById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: `post with id ${postId} does not exist!`
            });
        }


        return res.status(200).json({
            success: true,
            post: post
        })
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database."
        });
    }
});

//creates a post
router.post("/", async (req, res) => {
    const { userId, caption, imageUrl } = req.body;
    if (!userId || !caption || !imageUrl) {
        return res.status(400).json({
            success: false,
            message: "userId, caption, and imageUrl are all required parameters!"
        });
    }

    // if (!Number.isInteger(userId)) {
    //     return res.status(400).json({
    //         success: false,
    //         message: "userId must be an integer!"
    //     });
    // }

    if (!isValidString(caption) || !isValidString(imageUrl)) {
        return res.status(400).json({
            success: false,
            message: "caption or imageUrl contains illegal characters!"
        });
    }

    try {
        const user = await getUserById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: `user with id ${userId} does not exist!`
            });
        }

        const post = await createPost(userId, caption, imageUrl);
        const hashtags = extractHashtags(caption);
        if (hashtags.length > 0) {
            await linkHashtagsToPost(post, hashtags);
        }

        const postId = await getPostById(post);
        await produceFederatedPosts(postId);

        return res.status(201).json({
            success: true,
            message: `Post with id ${userId} captioned ${caption} at ${imageUrl} has been successfully created!`,
            post_id: post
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