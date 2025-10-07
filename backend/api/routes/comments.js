import express from "express";
import { get_db_connection } from '../models/rdbms.js';
import { getCommentById, getCommentsByPostId, createComment, getRootCommentsByPostId, getReplies } from "../models/queries/comments.js";
import { getPostById } from "../models/queries/posts.js";
import { getUserById } from "../models/queries/users.js";
import { isValidString } from "../helper.js";
import { ensureAuth } from "../middlewares/auth.js";

const db = get_db_connection();
const router = express.Router();

router.get("/comment/:commentId", async (req, res) => {
    let { commentId } = req.params;
    if (!commentId) {
        return res.status(400).json({
            success: false,
            message: "commentId is a required field!"
        });
    }

    commentId = parseFloat(commentId);
    if (!Number.isInteger(commentId)) {
        return res.status(400).json({
            success: false,
            message: "commentId must be an integer!"
        });
    }

    try {
        await db.connect();

        const comment = await getCommentById(commentId);
        if (!comment) {
            return res.status(404).json({
                success: false,
                message: `Comment with comment id ${commentId} does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            comment: comment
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

router.get("/replies/:commentId", async (req, res) => {
    let { commentId } = req.params;
    if (!commentId) {
        return res.status(400).json({
            success: false,
            message: "commentId is a required field!"
        });
    }

    commentId = parseFloat(commentId);
    if (!Number.isInteger(commentId)) {
        return res.status(400).json({
            success: false,
            message: "commentId must be an integer!"
        });
    }

    try {
        await db.connect();

        const replies = await getReplies(commentId);

        return res.status(200).json({
            success: true,
            replies: replies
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

router.get("/rootComments/:postId", async (req, res) => {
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

        const comments = await getRootCommentsByPostId(postId);
        if (!comments) {
            return res.status(404).json({
                success: false,
                message: `Comments with post id ${postId} does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            comments: comments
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

router.get("/post/:postId", async (req, res) => {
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

        const comments = await getCommentsByPostId(postId);
        if (!comments) {
            return res.status(404).json({
                success: false,
                message: `Comments with post id ${postId} does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            comments: comments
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

router.post("/", async (req, res) => {

    const { postId, userId, commentText, parentCommentId } = req.body;

    //note parentCommentId can be NULL
    if (!postId || !userId || !commentText) {
        return res.status(400).json({
            success: false,
            message: "postId, userId, and commentText are required fields!"
        });
    }

    if (!Number.isInteger(postId) || !Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "postId and userId must be integers!"
        })
    }

    if (parentCommentId != null) {
        if (!Number.isInteger(parentCommentId)) {
            return res.status(400).json({
                success: false,
                message: "parentCommentId must be an integer!"
            });
        }
    }

    if (!isValidString(commentText)) {
        return res.status(400).json({
            success: false,
            message: "commentText contains illegal characters!"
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

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        if (parentCommentId != null) {
            const commentExists = await getCommentById(parentCommentId);
            if (!commentExists) {
                return res.status(404).json({
                    success: false,
                    message: `Parent comment with id ${parentCommentId} does not exist!`
                });
            }
        }

        const commentId = await createComment(postId, userId, commentText, parentCommentId);



        return res.status(201).json({
            success: true,
            message: `Comment under post with post_id ${postId} by user with user_id ${userId} with text ${commentText} 
            has been successfully created ${parentCommentId != null ? `as a reply under a parent comment with comment_id ${parentCommentId}` : ``}.`,
            comment_id: commentId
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