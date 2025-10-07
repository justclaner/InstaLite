import { get_db_connection, set_db_connection, RelationalDB } from './rdbms.js';
import { checkUserExists, createUser, getUserByUsername, getUserById, updateUser, deleteUser } from './queries/users.js';
import { createPost, getPostById } from './queries/posts.js';
import { createComment, getCommentById, getCommentsByPostId } from './queries/comments.js';
import { likePost, unlikePost, getNumLikesPost } from './queries/likes.js';
import { getHashtagId, getHashtagText, addUserHashtag, deleteUserHashtag, getUserHashtags, getTopHashtags } from './queries/hashtags.js';
import { addFriend, removeFriend } from './queries/friends.js';
import { addPostRecommendation, deletePostRecommendation, getPostRecommendations } from './queries/recommendation.js';
import { createChatSession, addUserToChatSession, removeUserFromChatSession, sendMessage, getMessagesForSession } from './queries/chat.js';
import { hashPassword } from '../helper.js';
const db = get_db_connection();

const images = [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Red_Color.jpg/1536px-Red_Color.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/ee/Color-orange.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Solid_yellow.svg/2048px-Solid_yellow.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Solid_green.svg/2048px-Solid_green.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Solid_blue.svg/2048px-Solid_blue.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Solid_purple.svg/2048px-Solid_purple.svg.png",
]

async function createData() {
    try {
        const sample_db = await db.connect();
        await sample_db.connect();

        //await sample_db.send_sql('DROP TABLE IF EXISTS chat_messages');
        const totalUsers = 10;

        let userIds = [];
        //add users
        for (let i = 1; i <= totalUsers; i++) {
            const userData = {
                username: `client${i}`,
                password_hash: await hashPassword("1234", 10),
                first_name: `client-first${i}`,
                last_name: `client-last${i}`,
                birthday: '2000-01-01',
                affiliation: 'upenn',
                email: `test${i}@gmail.com`,
                profile_photo_url: images[(i - 1) % images.length]
            }
            await createUser(userData);
            const user = await getUserByUsername(`client${i}`);
            userIds.push(user.user_id);
        }

        //make everyone friends with each other
        for (let i = 0; i < totalUsers; i++) {
            for (let j = i + 1; j < totalUsers; j++) {
                await addFriend(userIds[i], userIds[j]);
            }
        }
    } catch (error) {
        console.error('Error dropping tables:', error);
    } finally {
        await db.close();
    }
}

createData();