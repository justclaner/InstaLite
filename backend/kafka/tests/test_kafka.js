import { get_db_connection } from '../../api/models/rdbms.js';
import kafka from '../kafka.js';
import { getUserByUsername } from '../../api/models/queries/users.js';
import { getPostById } from '../../api/models/queries/posts.js';
import { startConsumingFederatedPosts } from '../consumer.js';
import { jest } from '@jest/globals';

jest.setTimeout(30000)

// Connect to real database and Kafka
const consumer = kafka.consumer({ groupId: 'jokr' });
let db;
let postIds = [];

beforeAll(async () => {
    try {
        console.log('Setting up test environment...');
        db = await get_db_connection();
        await db.connect();
        console.log('Database connected successfully');
        
        console.log('Starting to consume messages from Kafka...');
        postIds = await startConsumingFederatedPosts({ timeout: 7000 });
        console.log(`Consumed ${postIds.length} posts from Kafka`);
    } catch (error) {
        console.error('Error in beforeAll:', error);
        throw error;
    }
}, 10000);

// Helper function to clean up test data
async function cleanupTestData() {
    if (postIds.length > 0) {
        for (const postId of postIds) {
            await db.send_sql('DELETE FROM posts WHERE post_id = ?', [postId]);
        }
    }
}

// Test 1: Consume messages from Kafka and return post IDs
test('consume messages from Kafka and return post IDs', async () => {    
    expect(postIds).not.toBeNull();
    expect(Array.isArray(postIds)).toBe(true);
    expect(postIds.length).toBeGreaterThan(0);
}, 10000);

// // Test 2: Verify posts exist in database
// test('verify posts exist in database', async () => {
//     for (const postId of postIds) {
//         const post = await getPostById(postId);
//         expect(post).not.toBeNull();
//     }
// }, 10000);

// // Test 3: Find specific posts in the stream
// test('find specific posts in the stream', async () => {    
//     console.log('Running test 3 - Finding specific posts');
//     const posts = await Promise.all(postIds.map(id => getPostById(id)));
//     console.log('Posts in stream:', posts);
    
//     const beansPost = posts.some(post => 
//         post.caption.includes('beans') || 
//         post.image_url.includes('https://beans.com')
//     );
//     expect(beansPost).toBe(true);

//     const testPost = posts.some(post => 
//         post.caption.includes('Testing') || 
//         post.image_url.includes('https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/JFK_Aerial_Nov_14_2018.jpg/960px-JFK_Aerial_Nov_14_2018.jpg')
//     );
//     expect(testPost).toBe(true);
// }, 10000);

// // Test 4: Verify post structure
// test('verify correct post structure', async () => {
//     for (const postId of postIds) {
//         const post = await getPostById(postId);
//         expect(post).toHaveProperty('post_id');
//         expect(post).toHaveProperty('caption');
//         expect(post).toHaveProperty('image_url');
//         expect(post).toHaveProperty('user_id');
//     }
// }, 10000);

// // Test 5: Verify users exist in database
// test('verify users exist in database', async () => {
//     for (const postId of postIds) {
//         const post = await getPostById(postId);
//         const user = await getUserByUsername(post.username);
//         expect(user).not.toBeNull();
//         expect(user).toHaveProperty('user_id');
//         expect(user).toHaveProperty('username');
//     }
// }, 30000);

// // Test 6: Find specific users in the stream
// test('find specific users in the stream', async () => {
//     const users = await Promise.all(postIds.map(async (id) => {
//         const post = await getPostById(id);
//         return getUserByUsername(post.username);
//     }));
    
//     expect(users.some(user => user.username.includes('beans'))).toBe(true);
//     expect(users.some(user => user.username.includes('bruh'))).toBe(true);
//     expect(users.some(user => user.username.includes('idk'))).toBe(true);
    
//     const beansUser = await getUserByUsername('beans');
//     expect(beansUser).not.toBeNull();
//     expect(beansUser).toHaveProperty('user_id');
//     expect(beansUser).toHaveProperty('username');
//     expect(beansUser).toHaveProperty('email');   
//     expect(beansUser.affiliation).toBe('beans.com');
// }, 10000);

// Clean up after all tests
afterAll(async () => {
    try {        
        await cleanupTestData();
        await db.close();
        await new Promise(resolve => setTimeout(() => resolve(), 50)); // avoid jest open handle error
        console.log('All tests completed and cleaned up.');
    } catch (error) {
        console.error('Error during cleanup:', error);
        throw error;
    }
}, 10000);