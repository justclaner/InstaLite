// Produce messages to Kafka

import kafka from './kafka.js';
import { getUserById, getUserByUsername } from '../api/models/queries/users.js';
import { createPost, getPostById } from '../api/models/queries/posts.js';
import { createUser } from '../api/models/queries/users.js';
import { get_db_connection } from '../api/models/rdbms.js';

const producer = kafka.producer();

const db = get_db_connection();
await db.connect();

const produceFederatedPosts = async (post) => {
    await producer.connect();

    if (!post.user_id) {
        throw new Error('Invalid post: missing user_id');
    }

    const user = await getUserById(post.user_id);
    if (!user) {
        throw new Error('Invalid post: missing user');
    }

    const packageJson = {
        post_json: {
            username: user?.username,
            source_site: 'jokr',
            post_uuid_within_site: post.post_id,
            post_text: post.caption,
            content_type: "text/plain"
        },
        attach: {
            image: post.image_url,
        }
    }

    const packageString = JSON.stringify(packageJson);

    console.log('Producing message:', packageJson);

    await producer.send({
        topic: 'FederatedPosts',
        messages: [ {value: packageString} ]
    }).then(producer.disconnect);
}

// Test producer
const testProducer = async () => {
    // const userId = await createUser({
    //     username: 'meow',
    //     affiliation: 'twitter',
    //     password_hash: 'test',
    //     first_name: 'bippy',
    //     last_name: 'popo',
    //     email: 'meow@gmail.com'
    // });

    let userId;
    const user = await getUserByUsername('rice_cake');
    if (!user) {
        userId = await createUser({
            username: 'rice_cake',
            affiliation: 'jokr',
            password_hash: 'test',
            first_name: 'bippy',
            last_name: 'popo',
            email: 'rice@gmail.com'
        });
    } else {
        userId = user.user_id;
    }

    const postId = await createPost(userId, 'hi im another rice cake', 'image.jpg');
    const post = await getPostById(postId);
    await produceFederatedPosts(post);
}

testProducer();

export { produceFederatedPosts };
