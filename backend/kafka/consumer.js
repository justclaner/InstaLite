// Consume messages from FederatedPosts topic

import kafka from './kafka.js';
import { get_db_connection } from '../api/models/rdbms.js';
import { createPost } from '../api/models/queries/posts.js';
import { checkForeignUserExists, checkUserExists, createUser, getForeignUser, getUserByUsername } from '../api/models/queries/users.js';
import { extractHashtags, linkHashtagsToPost } from '../api/models/queries/hashtags.js';

const TOPIC_NAMES = ["FederatedPosts", "Bluesky-Kafka"];

const db = get_db_connection();
await db.connect();

console.log('Starting Kafka consumer...');

/**
 * Consume messages from FederatedPosts topic
 * and return all posts
 */
const startConsumingFederatedPosts = async ({ timeout = 7000 } = {}) => {
    const consumer = kafka.consumer({ groupId: 'jokr-fed' });

    const posts = [];
    try {
        // Connect and subscribe to FederatedPosts topic
        await consumer.connect();
        await consumer.subscribe({ topic: TOPIC_NAMES[0], fromBeginning: true });
        console.log(`Subscribed to topic: ${TOPIC_NAMES[0]}`);

        // Consume messages
        console.log('Starting to consume messages...');
        await consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                try {
                    // console.log('Received a message!');
                    if (message.value) {
                        const messageData = JSON.parse(message.value.toString());
                        //console.log('Parsed message:', messageData);

                        // Only receive message with post_json 
                        let postData, attach;
                        if (messageData.post_json) {
                            postData = messageData.post_json;
                            console.log('');
                            // console.log('Message received:', postData);
                            if (messageData.attach) {
                                attach = messageData.attach;
                            }
                        } else {
                            // console.log('Invalid message format, skipping:', messageData);
                            return;
                        }

                        const username = postData.username;
                        const affiliation = postData.source_site;
                        const caption = postData.post_text;
                        const imageUrl = attach ? attach.attach_url : null;

                        if (affiliation === 'jokr') {
                            console.log('Skipping from my source:', affiliation);
                            return;
                        }

                        if (!username || !caption) {
                            // console.log('Missing required fields, skipping message');
                            return;
                        }

                        if (username.length > 30) { 
                            console.log('Username too long, skipping message');
                            return;
                        }

                        // Before creating a post, create the user if they don't exist
                        let userId;
                        const userExists = await checkUserExists(username);
                        if (!userExists) {
                            // New user yay
                            const userData = {
                                username: username,
                                affiliation: affiliation,
                                password_hash: generateRandomPasswordHash(),
                                first_name: 'Foreign',
                                last_name: 'User',
                                email: username + '@' + affiliation + '.com',
                            }
                            const newUser = await createUser(userData);
                            console.log(`New user created: ${newUser}`);
                            userId = newUser;
                        } else {
                            // Check if the user + foreign site match the existing user, if not skip the user
                            const foreignUserExists = await checkForeignUserExists(username, affiliation);
                            if (foreignUserExists) {
                                const user = await getForeignUser(username, affiliation);
                                if (!user) {
                                    return;
                                }
                                userId = user.user_id;
                                //console.log(`Using existing user: ${username} from ${affiliation}`);
                            } else {
                                console.log(`User ${username} exists but not from ${affiliation}, skipping...`);
                                return;
                            }
                        }

                        // Create the post
                        const postId = await createPost(userId, caption, imageUrl);
                        posts.push(postId);
                        console.log(`Post created: ${postId} by user ${username} from ${affiliation}`);

                    }

                } catch (error) {
                    console.error('Error processing message:', error);
                }
            }
        });

        // Reset the offset to the beginning
        // console.log('Resetting offset to beginning...');
        await consumer.seek({ topic: TOPIC_NAMES[0], partition: 0, offset: '0' });

    } catch (error) {
        console.error('Error in getFederatedPosts:', error);
        try {
            await consumer.stop();
            await consumer.disconnect();
        } catch (disconnectErr) {
            console.error('Error during disconnect:', disconnectErr);
        }
    }

    setTimeout(async () => {
        await consumer.stop();
        await consumer.disconnect();
    }, timeout);

    return posts;
};

/**
 * Consume messages from BlueSky topic 
 */
const startConsumingBlueSkyPosts = async ({ timeout = 7000 } = {}) => {
    const consumer = kafka.consumer({ groupId: 'jokr-bluesky' });

    const posts = [];
    try {
        // Connect and subscribe to BlueSky topic
        await consumer.connect();
        await consumer.subscribe({ topic: TOPIC_NAMES[1], fromBeginning: true });
        console.log(`Subscribed to topic: ${TOPIC_NAMES[1]}`);

        // Consume messages
        console.log('Starting to consume messages...');
        await consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                try {
                    // console.log('Received a message!');
                    if (message.value) {
                        const postData = JSON.parse(message.value.toString());
                        // console.log('Parsed message:', postData);

                        if (!postData) {
                            return;
                        }

                        const username = postData.username;
                        const affiliation = postData.source_site;
                        const caption = postData.post_text;
                        const imageUrl = postData.embed?.content?.[0] || null;

                        if (!username || !caption) {
                            // console.log('Missing required fields, skipping message');
                            return;
                        }

                        // Before creating a post, create the user if they don't exist
                        let userId;
                        const userExists = await checkUserExists(username);
                        if (!userExists) {
                            // New user yay
                            const userData = {
                                username: username,
                                affiliation: affiliation,
                                password_hash: generateRandomPasswordHash(),
                                first_name: 'BlueSky',
                                last_name: 'Author',
                                email: username + '@' + affiliation + '.com',
                            }
                            const newUser = await createUser(userData);
                            console.log(`New user created: ${newUser}`);
                            userId = newUser;
                        } else {
                            // Check if the user + foreign site match the existing user, if not skip the user
                            const foreignUserExists = await checkForeignUserExists(username, affiliation);
                            if (foreignUserExists) {
                                const user = await getForeignUser(username, affiliation);
                                if (!user) {
                                    return;
                                }
                                userId = user.user_id;
                                // console.log(`Using existing user: ${username} from ${affiliation}`);
                            } else {
                                console.log(`User ${username} exists but not from ${affiliation}, skipping...`);
                                return;
                            }
                        }

                        // Create the post
                        const postId = await createPost(userId, caption, imageUrl);
                        posts.push(postId);
                        console.log(`Post created: ${postId} by user ${username} from ${affiliation}`);
                    }

                } catch (error) {
                    console.error('Error processing message:', error);
                }
            }
        });

        // Reset the offset to the beginning
        // console.log('Resetting offset to beginning...');
        await consumer.seek({ topic: TOPIC_NAMES[1], partition: 0, offset: '0' });

    } catch (error) {
        console.error('Error in startConsumingBlueSkyPosts:', error);
        try {
            await consumer.stop();
            await consumer.disconnect();
        } catch (disconnectErr) {
            console.error('Error during disconnect:', disconnectErr);
        }
    }

    setTimeout(async () => {
        await consumer.stop();
        await consumer.disconnect();
    }, timeout);

    return posts;
};

const generateRandomPasswordHash = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export {
    startConsumingFederatedPosts,
    startConsumingBlueSkyPosts,
    generateRandomPasswordHash
}
