import express from "express";
import { get_db_connection } from '../models/rdbms.js';
import { addFriend, removeFriend } from "../models/queries/friends.js";
import { getUserById } from "../models/queries/users.js";
import { getFriends, getNonFriends } from "../models/queries/friends.js";
import { ensureAuth } from "../middlewares/auth.js";

const db = get_db_connection();
const router = express.Router();



router.post("/add", async (req, res) => {
    const { user1, user2 } = req.body;
    if (!user1 || !user2) {
        return res.status(400).json({
            success: false,
            message: "user1 and user2 are required (user_id) fields!"
        });
    }

    if (!Number.isInteger(user1) || !Number.isInteger(user2)) {
        return res.status(400).json({
            success: false,
            message: "user1 and user2 must be integers!"
        })
    }

    try {
        await db.connect();

        const user1Exists = getUserById(user1);
        if (!user1Exists) {
            return res.status(404).json({
                success: false,
                message: `user1 with id ${user1} does not exist!`
            });
        }

        const user2Exists = getUserById(user2);
        if (!user2Exists) {
            return res.status(404).json({
                success: false,
                message: `user2 with id ${user2} does not exist!`
            });
        }

        const friendsRequest = await addFriend(user1, user2);
        if (friendsRequest.error && friendsRequest.error.length > 0) {
            return res.status(400).json({
                success: false,
                message: `user1 with id ${user1} and user2 with id ${user2} are already friends!`,
                result: friendsRequest
            });
        }


        return res.status(201).json({
            success: true,
            message: `Successfully added user1 with id ${user1} and user2 with id ${user2} as friends!`,
            result: friendsRequest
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

//get all friends of user
router.get("/get/:userId", async (req, res) => {
    let { userId } = req.params;
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "userId is a required field"
        });
    }
    userId = parseFloat(userId);
    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userID must be an integer"
        });
    }

    try {
        await db.connect();
        const friendsOfUser = await getFriends(userId);

        return res.status(200).json({
            success: true,
            friends: friendsOfUser
        });
    }
    catch (error) {
        console.log("Unable to get friends list of user", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve friends list data",
            error: error
        });
    }

})

router.get("/nonFriends/:userId", async (req, res) => {
    let { userId } = req.params;
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "userId is a required field"
        });
    }
    userId = parseFloat(userId);
    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "userID must be an integer"
        });
    }

    try {
        await db.connect();
        const nonFriends = await getNonFriends(userId);


        return res.status(200).json({
            success: true,
            nonFriends: nonFriends
        });
    }
    catch (error) {
        console.log("Unable to get friends list of user", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve friends list data",
            error: error
        });
    }
})

router.post("/remove", async (req, res) => {
    const { user1, user2 } = req.body;
    if (!user1 || !user2) {
        return res.status(400).json({
            success: false,
            message: "user1 and user2 are required (user_id) fields!"
        });
    }

    if (!Number.isInteger(user1) || !Number.isInteger(user2)) {
        return res.status(400).json({
            success: false,
            message: "user1 and user2 must be integers!"
        })
    }

    try {
        await db.connect();

        const user1Exists = getUserById(user1);
        if (!user1Exists) {
            return res.status(404).json({
                success: false,
                message: `user1 with id ${user1} does not exist!`
            });
        }

        const user2Exists = getUserById(user2);
        if (!user2Exists) {
            return res.status(404).json({
                success: false,
                message: `user2 with id ${user2} does not exist!`
            });
        }

        const friendsRequest = await removeFriend(user1, user2);


        return res.status(201).json({
            success: true,
            message: `user1 with id ${user1} and user2 with id ${user2} are no longer friends (if they were before)!`,
            result: friendsRequest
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


export default router;