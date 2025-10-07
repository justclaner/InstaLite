import { getFederatedPosts } from './consumer.js';
import { produceFederatedPosts } from './producer.js';
import { createPost, getPostById } from '../api/models/queries/posts.js';
import { createUser, getUserByUsername } from '../api/models/queries/users.js';

async function main() {
    // Consume
    try {
        const postIds = await getFederatedPosts({ timeout: 7000 });
        console.log('Post IDs:', postIds);
    } catch (error) {
        console.error('Error in main:', error);
    } 

    // Produce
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

main();