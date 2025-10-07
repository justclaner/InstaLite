import express from "express";
// import bcrypt from "bcrypt";
// import { get_db_connection } from '../models/rdbms.js';
import {
    checkUserExists,
    createUser,
    getUserByUsername,
    getUserById,
    updateUser,
    deleteUser,
} from "../models/queries/users.js";
import {
    isValidString,
    isValidEmail,
    isValidDate,
    hashPassword,
    isCorrectPassword,
} from "../helper.js";
import { ensureAuth } from "../middlewares/auth.js";

// const db = get_db_connection();
const router = express.Router();

const saltRounds = 10;

// authenticate
router.post("/auth", async (req, res) => {
    console.log("body of auth: ");
    console.log(req.body);
    const { userId, username, password } = req.body;
    if ((!userId && !username) || !password) {
        return res.status(400).json({
            success: false,
            message: "(userId or username) and password are required fields!"
        });
    }
    console.log("logging in...");
    console.log(userId, username);


    try {
        // await db.connect();

        const user = userId ? await getUserById(userId) : await getUserByUsername(username);
        console.log(userId ? await getUserById(userId) : await getUserByUsername(username));
        console.log(await getUserById(userId));
        console.log(await getUserByUsername(username));
        console.log(user);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        const isAuthenticated = await isCorrectPassword(password, user.password_hash);
        console.log(isAuthenticated);
        if (!isAuthenticated) {
            return res.status(401).json({
                success: false,
                message: `The password '${password}' did not match the password of the user with id ${userId}`
            });
        }

        req.session.user_id = user.user_id;
        req.session.save();
        return res.status(200).json({
            success: true,
            // return the authenticated user’s ID (and any other safe fields)
            user: {
                user_id: user.user_id,
                username: user.username
            },
            message: `Authenticated as ${user.username}.`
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

// creates a user
router.post("/", async (req, res) => {
    const {
        username, password,
        first_name, last_name,
        birthday, affiliation,
        email, profile_photo_url
    } = req.body;

    if (!username || !password || !first_name || !last_name || !birthday || !affiliation || !email || !profile_photo_url) {
        return res.status(400).json({
            success: false,
            message: "Not all the fields are present in the request body!"
        });
    }

    const fields = [username, password, first_name, last_name, birthday, affiliation, email, profile_photo_url];
    for (let i = 0; i < fields.length; i++) {
        if (typeof fields[i] != "string") {
            return res.status(400).json({
                success: false,
                message: `${fields[i]} is not a string!`
            });
        }
    }

    if (typeof username != "string" || typeof password != "string" || typeof first_name != "string"
        || typeof last_name != "string" || typeof birthday != "string" || typeof affiliation != "string"
        || typeof email != "string" || typeof profile_photo_url != "string"
    ) {
        const fields = []
        return res.status(400).json({
            success: false,
            message: `At least one of the fields is not a string!`
        });
    }

    if (!isValidString(username) || !isValidString(first_name)
        || !isValidString(last_name) || !isValidString(birthday) || !isValidString(affiliation)
        || !isValidString(email) || !isValidString(profile_photo_url)) {
        return res.status(400).json({
            success: false,
            message: `At least one of the fields contains illegal character(s)!`
        });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({
            success: false,
            message: "Invalid email provided!"
        });
    }

    if (!isValidDate(birthday)) {
        return res.status(400).json({
            success: false,
            message: "Invalid date provided!"
        });
    }

    try {
        // await db.connect();

        const userExists = await checkUserExists(username);
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: `User with username ${username} already exists!`
            });
        }

        const hashed_password = await hashPassword(password, saltRounds);

        const userData = {
            username: username,
            password_hash: hashed_password,
            first_name: first_name,
            last_name: last_name,
            birthday: birthday,
            affiliation: affiliation,
            email: email,
            profile_photo_url: profile_photo_url
        }

        const newUser = await createUser(userData);

        //get user id from newly created user
        const user = await getUserByUsername(username);

        req.session.user_id = user.user_id;
        req.session.save();


        return res.status(201).json({
            success: true,
            message: "User successfully created",
            result: newUser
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

// updates a user
router.put("/", async (req, res) => {

    const userId = req.session.user_id;

    let user;
    try {
        user = await getUserById(userId);
    } catch (e) {
        console.error("DB error fetching user:", e);
        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }

    if (!user) {
        return res.status(404).json({
            success: false,
            message: `User ${userId} not found.`
        });
    }

    let {
        username,
        password_hash,
        first_name,
        last_name,
        birthday,
        affiliation,
        email,
        profile_photo_url,
        actor_name,
        actor_embedding,
        actor_id,
    } = req.body;

    const updates = {};

    if (username !== undefined) {
        if (!isValidString(username)) {
            return res.status(400).json({ success: false, message: "Invalid username." });
        }
        if (username !== user.username) {
            const taken = await checkUserExists(username);
            if (taken) {
                return res.status(400).json({ success: false, message: "Username already taken." });
            }
        }
        updates.username = username;
    }

    if (password_hash !== undefined) {
        if (!isValidString(password_hash)) {
            return res.status(400).json({ success: false, message: "Invalid password." });
        }
        updates.password_hash = password_hash;
    }

    if (first_name !== undefined) {
        if (!isValidString(first_name)) {
            return res.status(400).json({ success: false, message: "Invalid first_name." });
        }
        updates.first_name = first_name;
    }

    if (last_name !== undefined) {
        if (!isValidString(last_name)) {
            return res.status(400).json({ success: false, message: "Invalid last_name." });
        }
        updates.last_name = last_name;
    }

    if (birthday !== undefined) {
        if (!(birthday)) {
            return res.status(400).json({ success: false, message: "Invalid birthday." });
        }
        updates.birthday = birthday;
    }

    if (affiliation !== undefined) {
        if (!isValidString(affiliation)) {
            return res.status(400).json({ success: false, message: "Invalid affiliation." });
        }
        updates.affiliation = affiliation;
    }

    if (email !== undefined) {
        if (!isValidEmail(email)) {
            return res.status(400).json({ success: false, message: "Invalid email." });
        }
        updates.email = email;
    }

    if (profile_photo_url !== undefined) {
        if (!isValidString(profile_photo_url)) {
            return res.status(400).json({ success: false, message: "Invalid profile_photo_url." });
        }
        updates.profile_photo_url = profile_photo_url;
    }

    if (actor_name !== undefined) {
        if (!isValidString(actor_name)) {
            return res.status(400).json({ success: false, message: "Invalid actor_name." });
        }
        updates.actor_name = actor_name;
    }

    if (actor_embedding !== undefined) {
        if (!(actor_embedding)) {
            return res.status(400).json({ success: false, message: "Invalid actor_embedding." });
        }
        updates.actor_embedding = actor_embedding;
    }

    if (actor_id !== undefined) {
        if (!isValidString(actor_id)) {
            return res.status(400).json({ success: false, message: "Invalid actor_id." });
        }
        updates.actor_id = actor_id;
    }

    // 5) If nothing to update, bail out
    if (Object.keys(updates).length === 0) {
        return res.status(200).json({
            success: false,
            message: "No valid fields provided to update."
        });
    }

    try {

        const updated = await updateUser(userId, updates);
        return res.status(200).json({
            success: true,
            message: "User updated successfully.",
            result: updated
        });

    } catch (e) {
        console.error("DB error updating user:", e);
        return res.status(500).json({
            success: false,
            message: "Internal server error updating user."
        });
    }
});

// check if user with username exists
router.get("/username/:username", async (req, res) => {
    const { username } = req.params;
    if (!username) {
        return res.status(400).json({
            success: false,
            message: "Username is a required parameter!"
        });
    }

    if (typeof username != "string") {
        return res.status(400).json({
            success: false,
            message: "Username must be a string!"
        });
    }

    if (!isValidString(username)) {
        return res.status(400).json({
            success: false,
            message: `Username ${username} contains illegal characters!`
        });
    }

    try {
        // await db.connect();

        const userExists = await checkUserExists(username);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with username ${username} does not exist!`
            })
        }
        const user = await getUserByUsername(username);

        return res.status(200).json({
            success: true,
            user: user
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

// gets user by user_id
router.get("/id/:userId", async (req, res) => {
    let { userId } = req.params;
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "UserId is a required parameter!"
        });
    }

    userId = parseInt(userId, 10);

    if (!Number.isInteger(userId)) {
        return res.status(400).json({
            success: false,
            message: "UserId must be an integer!"
        });
    }

    try {
        // await db.connect();

        //console.log(userId);

        const user = await getUserById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }
        // console.log(user);
        // if (db != null) {
        //       
        // }
        return res.status(200).json({
            success: true,
            user: user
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

// deletes a user
router.delete("/:userId", async (req, res) => {
    let { userId } = req.params;
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "userId is a required parameter!"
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
        // await db.connect();

        const userExists = await getUserById(userId);
        if (!userExists) {
            return res.status(404).json({
                success: false,
                message: `User with id ${userId} does not exist!`
            });
        }

        const deletedUser = await deleteUser(userId);


        return res.status(200).json({
            success: true,
            message: "User successfully deleted",
            result: deletedUser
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

// logout
router.get("/logout", async (req, res) => {
    req.session.user_id = null;
    req.session.save();
    return res.status(200).json({
        success: true,
        message: "Successfully logged out!"
    });
});

// not sure what this does
router.get("/clientId", async (req, res) => {

    if (!Number.isInteger(req.session.user_id)) {
        return res.status(400).json({
            success: false,
            message: "user_id stored in the session was not an integer."
        });
    }

    return res.status(200).json({
        success: true,
        user_id: req.session.user_id
    });
})


export default router;