import express from "express";
import fs from 'fs';
const config = JSON.parse(fs.readFileSync('backend/api/config.json', 'utf8'));

// websocket shenanigans
import http from "http";  // need to do this to attach websocket 
import { Server } from "socket.io";
import { socketOperations } from "./socket.js";

// authentication
// import passport from "passport";
import session from "express-session";
import MySQLStoreInit from "express-mysql-session";
import cors from "cors";

// routes
import usersRouter from "./routes/users.js";
import postsRouter from "./routes/posts.js";
import commentsRouter from "./routes/comments.js";
import likesRouter from "./routes/likes.js";
import friendsRouter from "./routes/friends.js";
import hashtagsRouter from "./routes/hashtags.js";
import recommendationsRouter from "./routes/recommendations.js";
import chatRouter from "./routes/chat.js";
import faceRouter from "./routes/face.js";
import imagesRouter from "./routes/images.js";
import chatBotRouter from "./routes/chatbot.js";
import authRouter from "./routes/auth.js";

import { startConsumingFederatedPosts, startConsumingBlueSkyPosts } from "../kafka/consumer.js";

// currently unused imports
import { getUserById, getUserinfo } from "./models/queries/users.js";
import {
    createChatSession,
    sendMessage,
    getMessagesForSession,
    // getUserinfo,
    isUserInChat,
    removeUserFromChatSession,
    addUserToChatSession
} from "./models/queries/chat.js";

const app = express();
app.set("trust proxy", 1);

const MySQLStore = MySQLStoreInit(session);
const sessionStore = new MySQLStore({
    host: config.database.host,
    port: config.database.port,
    user: config.database.user,
    password: config.database.password,
    database: config.database.database
});

app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:5174", "http://ec2-54-82-98-254.compute-1.amazonaws.com", "http://54.158.229.227"],
    credentials: true
}));

app.use(express.json());

app.use(session({
    store: sessionStore,
    name: "instalite.sid",
    secret: config.session_secret || 'instalite_jokr',
    saveUninitialized: false,
    resave: false,
    cookie: {
        secure: false,
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 20 * 24 * 60 * 60 * 1000
    }
}));

// app.use(passport.initialize());
// app.use(passport.session());

app.use("/users", usersRouter);
app.use("/posts", postsRouter);
app.use("/comments", commentsRouter);
app.use("/likes", likesRouter);
app.use("/friends", friendsRouter);
app.use("/hashtags", hashtagsRouter);
app.use("/recommendations", recommendationsRouter);
app.use("/chat", chatRouter);
app.use("/face", faceRouter);
app.use("/images", imagesRouter);
app.use("/askChat", chatBotRouter);
app.use("/auth", authRouter);

const server = http.createServer(app);
export const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

io.on("connection", socketOperations);

try {
    if (process.env.NODE_ENV != "test") {
        server.listen(4567, () => {
            console.log("Server is running on port 4567.");
        });
        await startConsumingFederatedPosts({ timeout: 10000 });
        await startConsumingBlueSkyPosts({ timeout: 10000 });
    }
} catch (e) {
    console.log("server failed to start", e);
}

export default server;