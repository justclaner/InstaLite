import express from "express";
import { get_db_connection } from '../models/rdbms.js';
import {
    getHashtagId,
    getHashtagText,
    linkHashtagsToPost,
    createHashtag,
    getTopHashtags,
    addUserHashtag,
    deleteUserHashtag,
    getUserHashtags
} from "../models/queries/hashtags.js";
import { getPostById } from "../models/queries/posts.js";
import { getUserById } from "../models/queries/users.js";
import { isValidString } from "../helper.js";
import { ensureAuth } from "../middlewares/auth.js";

const db = get_db_connection();
const router = express.Router();

router.get("/text/", async (req, res) => {
    return res.status(200).json({
        success: false,
        message: "Make sure to use UTF-8 encoding. Use '%23' for #."
    });
});

//get hashtag by text
router.get("/text/:hashtagText", async (req, res) => {
    const { hashtagText } = req.params;
    if (!hashtagText) {
        return res.status(400).json({
            success: false,
            message: "hashtagId is a required field!"
        });
    }

    if (typeof hashtagText != "string") {
        return res.status(400).json({
            success: false,
            message: "hashtagText must be a string!"
        });
    }

    if (hashtagText.length == 0 || hashtagText == "") {
        return res.status(400).json({
            success: false,
            message: "hashtagText must not be empty!"
        });
    }

    if (!isValidString(hashtagText)) {
        return res.status(400).json({
            success: false,
            message: "hashtagText contains illegal characters!"
        });
    }

    try {

        const hashtagId = await getHashtagId(hashtagText);
        if (hashtagId == null) {
            return res.status(404).json({
                success: false,
                message: `Hashtag with hashtag_text ${hashtagText} does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            hashtag_id: hashtagId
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

//get hashtag by id
router.get("/hashtagId/:hashtagId", async (req, res) => {
    let { hashtagId } = req.params;
    if (!hashtagId) {
        return res.status(400).json({
            success: false,
            message: "hashtagId is a required field!"
        });
    }

    hashtagId = parseFloat(hashtagId);

    if (!Number.isInteger(hashtagId)) {
        return res.status(400).json({
            success: false,
            message: "hashtagId must be an integer!"
        });
    }

    try {

        const hashtagText = await getHashtagText(hashtagId);
        if (hashtagText == null) {
            return res.status(404).json({
                success: false,
                message: `Hashtag with hashtag_id ${hashtagId} does not exist!`
            });
        }

        return res.status(200).json({
            success: true,
            hashtag_text: hashtagText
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

router.get("/top", async (req, res) => {
    try {
        const topHashtags = await getTopHashtags();

        return res.status(200).json({
            success: true,
            hashtags: topHashtags,
            message: `There are currently ${topHashtags.length} top hashtags!`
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

router.get("/user/:userId", async (req, res) => {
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
            message: "userId must be an integer!"
        });
    }

    try {
        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        const userHashtags = await getUserHashtags(userId);

        return res.status(200).json({
            success: true,
            hashtags: userHashtags,
            message: `user with id ${userId} currently has ${userHashtags.length} hashtags!`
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
    const { hashtagText } = req.body;
    if (!hashtagText) {
        return res.status(400).json({
            success: false,
            message: "hashtagText is a required field!"
        });
    }

    if (hashtagText.length < 2) {
        return res.status(400).json({
            success: false,
            message: "hashtagText must be at least two characters!"
        });
    }

    if (hashtagText[0] != '#') {
        return res.status(400).json({
            success: false,
            message: "hashtagText[0] must be '#'!"
        });
    }

    if (!isValidString(hashtagText)) {
        return res.status(400).json({
            success: false,
            message: "hashtagText contained illegal characters!"
        });
    }

    try {
        const hashtagId = await createHashtag(hashtagText);

        if (!hashtagId) {
            return res.status(400).json({
                success: false,
                message: "An unknown error occurred! Most likely a hashtag with this text already exists."
            });
        }

        return res.status(201).json({
            success: true,
            hashtag_id: hashtagId
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({
            success: false,
            error: e,
            message: "An error occurred in the database. Most likely a hashtag with this text already exists."
        });
    }
})

//link an array of hashtags (strings) to a post
router.post("/link", async (req, res) => {
    const { postId, hashtagTexts } = req.body;
    if (!postId || !hashtagTexts) {
        return res.status(400).json({
            success: false,
            message: "postId and hashtagTexts (array of strings) are required fields!"
        });
    }

    if (!Number.isInteger(postId)) {
        return res.status(400).json({
            success: false,
            message: "postId must be an integer!"
        });
    }

    if (typeof hashtagTexts != "object") {
        return res.status(400).json({
            success: false,
            message: "hashtagTexts must be an array!"
        });
    }

    if (hashtagTexts.length == 0) {
        return res.status(400).json({
            success: false,
            message: "hashtagTexts must be a non-empty array!"
        });
    }

    if (typeof hashtagTexts[0] != "string") {
        return res.status(400).json({
            success: false,
            message: "hashtagTexts must be a non-empty array of strings!"
        });
    }

    for (let i = 0; i < hashtagTexts.length; i++) {
        const str = hashtagTexts[i];
        if (str == null) {
            return res.status(400).json({
                success: false,
                message: `hashtagTexts[${i}] is null (can not be)!`
            });
        }

        if (str.length == 0 || str == "") {
            return res.status(400).json({
                success: false,
                message: `hashtagTexts[${i}] is empty ("")!`
            });
        }

        if (str[0] != "#") {
            return res.status(400).json({
                success: false,
                message: `hashtagTexts[${i}][0] must be '#'!`
            });
        }

        if (!isValidString(str)) {
            return res.status(400).json({
                success: false,
                message: `hashtagTexts[${i}] contains illegal characters!`
            });
        }
    }

    try {

        const postExists = await getPostById(postId);
        if (!postExists) {
            return res.status(404).json({
                success: false,
                message: `Post with id ${postId} does not exist!`
            });
        }

        const linkRequest = await linkHashtagsToPost(postId, hashtagTexts);

        //TO-DO, when linkHashtagsToPost has been updated, add result and check if result has errors
        return res.status(200).json({
            success: true,
            message: `hashtags with texts ${hashtagTexts} has been successfully linked to post with post_id ${postId}`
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

//add a user hashtag
router.post("/user", async (req, res) => {
    const { userId, hashtagId } = req.body;
    if (!userId || !hashtagId) {
        return res.status(400).json({
            success: false,
            message: "userId and hashtagId are required fields!"
        });
    }

    if (!Number.isInteger(userId) || !Number.isInteger(hashtagId)) {
        return res.status(400).json({
            success: false,
            message: "userId and hashtagId must be integers!"
        });
    }
    try {

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        const hashtagExists = await getHashtagText(hashtagId);
        if (!hashtagExists) {
            return res.status(404).json({
                success: false,
                message: `Hashtag with id ${hashtagId} does not exist!`
            });
        }

        const userHashtag = await addUserHashtag(userId, hashtagId);

        if (userHashtag.error != null) {
            return res.status(400).json({
                success: false,
                message: `User with id ${userId} has already added a hashtag with id ${hashtagId}`,
                result: userHashtag
            });
        }

        return res.status(200).json({
            success: true,
            message: `User with id ${userId} has successfully added a hashtag with id ${hashtagId}`,
            result: userHashtag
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

//delete a user hashtag
router.delete("/user", async (req, res) => {
    const { userId, hashtagId } = req.body;
    if (!userId || !hashtagId) {
        return res.status(400).json({
            success: false,
            message: "userId and hashtagId are required fields!"
        });
    }

    if (!Number.isInteger(userId) || !Number.isInteger(hashtagId)) {
        return res.status(400).json({
            success: false,
            message: "userId and hashtagId must be integers!"
        });
    }
    try {
        const deleteRequest = await deleteUserHashtag(userId, hashtagId);

        return res.status(200).json({
            success: true,
            message: `User with id ${userId} has successfully removed a hashtag with id ${hashtagId} (if they ever had it)`,
            result: deleteRequest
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