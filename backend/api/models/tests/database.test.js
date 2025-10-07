import { get_db_connection, set_db_connection, RelationalDB } from '../rdbms.js';
import { checkUserExists, createUser, getUserByUsername, getUserById, updateUser, deleteUser } from '../queries/users.js';
import { createPost, getPostById } from '../queries/posts.js';
import { createComment, getCommentById, getCommentsByPostId } from '../queries/comments.js';
import { likePost, unlikePost, getNumLikesPost } from '../queries/likes.js';
import { getHashtagId, getHashtagText, addUserHashtag, deleteUserHashtag, getUserHashtags, getTopHashtags } from '../queries/hashtags.js';
import { addFriend, removeFriend } from '../queries/friends.js';
import { addPostRecommendation, deletePostRecommendation, getPostRecommendations, addHashtagRecommendation, getTopRecommendedHashtags, deleteHashtagRecommendation } from '../queries/recommendation.js';
import { createChatSession, addUserToChatSession, removeUserFromChatSession, sendMessage, getMessagesForSession } from '../queries/chat.js';

const db = get_db_connection();

function getAllMethods(obj) {
	return Object.keys(obj)
		.filter((key) => typeof obj[key] === 'function')
		.map((key) => obj[key]);
}

async function populate_mock_db() {
	try {
		var sample_db = await db.connect();

		// Delete existing data from mock tables
		await sample_db.send_sql('DELETE FROM chat_messages');
		await sample_db.send_sql('DELETE FROM chat_participants');
		await sample_db.send_sql('DELETE FROM user_recommendations');
		await sample_db.send_sql('DELETE FROM post_recommendations');
		await sample_db.send_sql('DELETE FROM hashtag_recommendations');
		await sample_db.send_sql('DELETE FROM user_hashtags');
		await sample_db.send_sql('DELETE FROM post_hashtags');
		await sample_db.send_sql('DELETE FROM friends');
		await sample_db.send_sql('DELETE FROM likes');
		await sample_db.send_sql('DELETE FROM comments WHERE parent_comment_id IS NOT NULL');
		await sample_db.send_sql('DELETE FROM comments');
		await sample_db.send_sql('DELETE FROM posts');
		await sample_db.send_sql('DELETE FROM users');
		await sample_db.send_sql('DELETE FROM chat_sessions');
		await sample_db.send_sql('DELETE FROM hashtags');
		await sample_db.send_sql('DELETE FROM actors');

		// Create mock tables
		// 1. Actors
		await sample_db.send_sql(`
			INSERT INTO actors (actor_id, actor_name)
			VALUES 
				(201, 'Actor One'),
				(202, 'Actor Two'),
				(203, 'Actor Three'),
				(204, 'Actor Four')
		`);

		// 2. Users
		await sample_db.send_sql(`
			INSERT IGNORE INTO users 
				(username, password_hash, first_name, last_name, birthday, affiliation, email, profile_photo_url, actor_id, last_seen) 
			VALUES 
				(?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
				(?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
				(?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
				(?, ?, ?, ?, ?, ?, ?, ?, ?, ?),
				(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`, [
			'user1', 'password_hash1', 'First1', 'Last1', '1995-05-10', 'University A', 'user1@example.com', 'http://example.com/photo1.jpg', 201, '2024-04-09 13:00:00',
			'user2', 'password_hash2', 'First2', 'Last2', '1998-08-22', 'College B', 'user2@example.com', 'http://example.com/photo2.jpg', 202, '2024-04-09 14:00:00',
			'user3', 'password_hash3', 'First3', 'Last3', '2001-12-05', 'Institute C', 'user3@example.com', 'http://example.com/photo3.jpg', 203, '2024-04-09 15:00:00',
			'user4', 'password_hash4', 'First4', 'Last4', '1990-02-14', 'School D', 'user4@example.com', 'http://example.com/photo4.jpg', 204, '2024-04-09 16:00:00',
			'user5', 'password_hash5', 'First5', 'Last5', '1990-02-14', 'School E', 'user5@example.com', 'http://example.com/photo5.jpg', 204, '2024-04-09 16:00:00',
		]);

	} catch (error) {
		console.log(error);
	}
};

/**
* Initialization - set up mock database connection
*/
beforeAll(async () => {
	const result = await populate_mock_db();

	var raw_db = get_db_connection();
	var mock_db = {
		send_sql: (sql, parms = [], callback) => {
			raw_db.send_sql(sql, parms).then((result) => {
				callback(null, result);
			}).catch((error) => {
				console.log("SQL error" + error);
				callback(error, null);
			});
		},
		insert_items: (sql, parms = [], callback) => {
			raw_db.insert_items(sql, parms).then((result) => {
				callback(null, result);
			}).catch((error) => {
				console.log("SQL error" + error);
				callback(error, null);
			});
		},
		create_tables: (sql, parms = [], callback) => {
			raw_db.create_tables(sql, parms).then((result) => {
				callback(null, result);
			}).catch((error) => {
				console.log("SQL error" + error);
				callback(error, null);
			});
		},
		connect: async () => {
			return await raw_db.connect();
		},
		close: () => {
			return raw_db.close();
		}
	}
	set_db_connection(mock_db);

}, 20000);

/**
* User tests
*/
test('Check if user exists', async () => {
	let result = await checkUserExists('user1');
	expect(result).toBe(true);

	result = await checkUserExists('nonexistentuser');
	expect(result).toBe(false);
});

test('Create a new user', async () => {
	const userData = {
		username: 'newuser',
		password_hash: 'newpasswordhash',
		first_name: 'New',
		last_name: 'User',
		birthday: '2000-01-01',
		affiliation: 'New University',
		email: 'new@gmail.com',
		profile_photo_url: 'http://example.com/newuser.jpg'
	};
	const result = await createUser(userData);
	console.log('User created in test:', result);
	console.log(result);
	const userExists = await checkUserExists('newuser');
	expect(userExists).toBe(true);
});

test('Get user by username', async () => {
	const username = 'user1';
	const result = await getUserByUsername(username);
	console.log('User retrieved in test:', result);
	expect(result).not.toBeNull();
	expect(result.username).toBe(username);

	const nonExistentUser = await getUserByUsername('nonexistentuser');
	expect(nonExistentUser).toBeNull();
});

test('Update user', async () => {
	const userData = {
		username: 'updateduser',
		password_hash: 'updatedpasswordhash',
		first_name: 'Updated',
		last_name: 'User',
		birthday: '2000-01-01',
		affiliation: 'Updated University',
		email: 'update@gmail.com',
		profile_photo_url: 'http://example.com/updateduser.jpg'
	};

	const user1 = await getUserByUsername('user1');
	const result = await updateUser(user1.user_id, userData);
	console.log('User updated in test:', result);
	expect(result).toBe(1); // 1 row should be updated
	const updatedUser = await getUserByUsername('updateduser');
	expect(updatedUser).not.toBeNull();
	expect(updatedUser.username).toBe('updateduser');
});

test("Delete user", async () => {
	const user1 = await getUserByUsername('user4');
	const result = await deleteUser(user1.user_id);
	expect(result).toBe(1); // 1 row should be deleted
	const deletedUser = await getUserByUsername('user4');
	expect(deletedUser).toBeNull();
});

/**
* Post tests
*/
test('Create a new post with hashtags', async () => {
	const user2 = await getUserByUsername('user2');
	const caption = 'This is a post from user2 #yippie #im_hungri';
	const imageUrl = 'http://example.com/testpost.jpg';
	const result = await createPost(user2.user_id, caption, imageUrl);
	const post = await getPostById(result);

	// Check if the post was created successfully
	expect(post).not.toBeNull();
	expect(post.caption).toBe(caption);
	expect(post.image_url).toBe(imageUrl);
	expect(post.user_id).toBe(user2.user_id);
});

test('Test threaded comments', async () => {
	// User2 creates a post, user3 comments on it
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const postId = await createPost(user2.user_id, 'Another post from user2 #pipopipo', 'http://example.com/testpost.jpg');
	const commentText = 'This is a cmt from user3 #huh #im_hungri';
	const parentCommentId = null;
	const commentId = await createComment(postId, user3.user_id, commentText, parentCommentId);

	// Check if the comment was created successfully
	const comment = await getCommentById(commentId);
	expect(comment).not.toBeNull();
	expect(comment.comment_text).toBe(commentText);
	expect(comment.user_id).toBe(user3.user_id);
	expect(comment.post_id).toBe(postId);

	// User2 replies to user3's comment
	const replyText = 'This is a reply from user2 #reply';
	const replyCommentId = await createComment(postId, user2.user_id, replyText, commentId);
	const replyComment = await getCommentById(replyCommentId);
	expect(replyComment).not.toBeNull();
	expect(replyComment.comment_text).toBe(replyText);
	expect(replyComment.user_id).toBe(user2.user_id);
	expect(replyComment.post_id).toBe(postId);
	expect(replyComment.parent_comment_id).toBe(commentId);

	// Get all comments from the post
	const comments = await getCommentsByPostId(postId);
	expect(comments).not.toBeNull();
	expect(comments.length).toBeGreaterThan(0);
	console.log('Comments retrieved in test:', comments);

	// Test hashtags
	const hashtagId = await getHashtagId('#im_hungri');
	expect(hashtagId).not.toBeNull();
});

/**
* Like tests
*/
test('Test likes', async () => {
	// user2 creates a post, user3 likes
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const postId = await createPost(user2.user_id, 'Like this post', 'http://example.com/testpost.jpg');

	// user3 likes user2's post
	await likePost(postId, user3.user_id);
	let numLikes = await getNumLikesPost(postId);
	expect(numLikes).toBe(1); // 1 like should be added

	// user2 likes their own post
	await likePost(postId, user2.user_id);
	numLikes = await getNumLikesPost(postId);
	expect(numLikes).toBe(2);

	// user3 likes again
	await likePost(postId, user3.user_id);
	numLikes = await getNumLikesPost(postId);
	expect(numLikes).toBe(2); // should not increase

	// user3 unlikes
	await unlikePost(postId, user3.user_id);
	numLikes = await getNumLikesPost(postId);
	expect(numLikes).toBe(1); // 1 like should be removed

	// user3 unlikes again
	await unlikePost(postId, user3.user_id);
	numLikes = await getNumLikesPost(postId);
	expect(numLikes).toBe(1); // should not decrease

	// user2 unlikes
	await unlikePost(postId, user2.user_id);
	numLikes = await getNumLikesPost(postId);
	expect(numLikes).toBe(0);
});

/**
* Add friend test
*/
test('Add friends test', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');

	// user2 adds user3 as a friend
	let result = await addFriend(user2.user_id, user3.user_id);
	expect(result).toBe(1); // 1 row should be inserted

	// user3 adds user2 as a friend (they are already friends)
	result = await addFriend(user3.user_id, user2.user_id);
	console.log('Friendship already exists:', result);
});

test('Remove friends test', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');

	// user2 removes user3 as a friend
	let result = await removeFriend(user2.user_id, user3.user_id);
	expect(result).toBe(1); // 1 row should be deleted

	// user3 removes user2 as a friend (they are not friends anymore)
	result = await removeFriend(user3.user_id, user2.user_id);
	console.log('Friendship already removed:', result);
	expect(result).toBe(0); // 0 rows should be deleted
});

/**
 * Hashtag tests
 */

test('Get top hashtags', async () => {
	// add some posts with hashtags
	const user3 = await getUserByUsername('user3');
	const postId1 = await createPost(user3.user_id, '1 This hashtag should be the most popular #top', 'http://example.com/testpost1.jpg');
	const postId2 = await createPost(user3.user_id, '2 This hashtag should be the most popular #top', 'http://example.com/testpost2.jpg');
	const postId3 = await createPost(user3.user_id, '3 This hashtag should be the most popular #top', 'http://example.com/testpost3.jpg');
	const postId4 = await createPost(user3.user_id, '4 This hashtag should be the most popular #top', 'http://example.com/testpost4.jpg');
	const postId5 = await createPost(user3.user_id, '5 This hashtag should be the most popular #top', 'http://example.com/testpost5.jpg');

	const topHashtags = await getTopHashtags();
	expect(topHashtags).not.toBeNull();
	expect(topHashtags[0].hashtag_text).toBe('#top');
	expect(topHashtags[0].count).toBe(5);
});

test('Get hashtag ID', async () => {
	const hashtagText = '#yippie';
	const hashtagId = await getHashtagId(hashtagText);
	expect(hashtagId).not.toBeNull();
	const hashtagText2 = await getHashtagText(hashtagId);
	expect(hashtagText2).toBe(hashtagText);

	const nonExistentHashtagId = await getHashtagId('#nonexistenthashtag');
	expect(nonExistentHashtagId).toBeNull();
});

test('Add hashtag for user2', async () => {
	const user2 = await getUserByUsername('user2');
	const hashtagId = await getHashtagId('#yippie');
	const result = await addUserHashtag(user2.user_id, hashtagId);
	expect(result).toBe(1); // 1 row should be inserted
});

test('Add duplicate hashtag for user2', async () => {
	const user2 = await getUserByUsername('user2');
	const hashtagId = await getHashtagId('#yippie');
	const result = await addUserHashtag(user2.user_id, hashtagId);

	const expectedError = { error: 'User has already added this hashtag' };
	expect(result).toEqual(expectedError);
});

test('Delete hashtag for user2', async () => {
	const user2 = await getUserByUsername('user2');
	const hashtagId = await getHashtagId('#yippie');
	const result = await deleteUserHashtag(user2.user_id, hashtagId);
	expect(result).toBe(1); // 1 row should be deleted
});

test('Get all user2 hashtags', async () => {
	// Check if user2 has any hashtags
	const user2 = await getUserByUsername('user2');
	const hashtags = await getUserHashtags(user2.user_id);
	expect(hashtags).not.toBeNull();
	expect(hashtags.length).toBe(0);

	// Add 2 hashtags and check again
	const hashtagId1 = await getHashtagId('#huh');
	const hashtagId2 = await getHashtagId('#reply');
	const result1 = await addUserHashtag(user2.user_id, hashtagId1);
	const result2 = await addUserHashtag(user2.user_id, hashtagId2);
	expect(result1).toBe(1); // 1 row should be inserted
	expect(result2).toBe(1); // 1 row should be inserted
	const hashtagsAfterInsert = await getUserHashtags(user2.user_id);
	expect(hashtagsAfterInsert).not.toBeNull();
	expect(hashtagsAfterInsert.length).toBe(2);
	expect(hashtagsAfterInsert[0].hashtag_id).toBe(hashtagId1);
	expect(hashtagsAfterInsert[1].hashtag_id).toBe(hashtagId2);

	// Cleanup
	await deleteUserHashtag(user2.user_id, hashtagId1);
	await deleteUserHashtag(user2.user_id, hashtagId2);
});

/**
 * Recommendation tests
 */
test('Add post recommendation for user3', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const postId = await createPost(user2.user_id, 'Recommendation post', 'http://example.com/testpost.jpg');
	const weight = 0.8;
	const result = await addPostRecommendation(user3.user_id, postId, weight);
	expect(result).toBe(1); // 1 row should be inserted

	// adding duplicate recommendation
	const result2 = await addPostRecommendation(user3.user_id, postId, weight);
	const expectedError = { error: 'Post recommendation already exists' };
	expect(result2).toEqual(expectedError);
});

test('Get post recommendations for user3, then delete', async () => {
	const user3 = await getUserByUsername('user3');
	const recommendations = await getPostRecommendations(user3.user_id);
	console.log('Post recommendations retrieved in test:', recommendations);
	expect(recommendations).not.toBeNull();

	// cleanup
	const postId = recommendations[0][0].post_id;
	const result = await deletePostRecommendation(user3.user_id, postId);
	expect(result).toBe(1);
});

/**
 * Chat tests
 */
test('Create chat session', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const userIds = [user2.user_id, user3.user_id];
	const chatSessionId = await createChatSession('user2 & user3 chat', userIds);
	expect(chatSessionId).not.toBeNull();

	// Check if the chat session was created successfully
	const chatSession = await db.send_sql('SELECT * FROM chat_sessions WHERE session_id = ?', [chatSessionId]);
	expect(chatSession[0].length).toBe(1);
});

test('Create a group chat and add user5 to chat session twice', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const user5 = await getUserByUsername('user5');
	const chatSessionId = await createChatSession('Group Chat: 2, 3, 5', [user2.user_id, user3.user_id]);
	const result = await addUserToChatSession(chatSessionId, user5.user_id);
	expect(result).toBe(1); // 1 row should be inserted
	const chatSession = await db.send_sql('SELECT * FROM chat_participants WHERE session_id = ? AND user_id = ?', [chatSessionId, user3.user_id]);
	expect(chatSession[0].length).toBe(1);
	const add5Again = await addUserToChatSession(chatSessionId, user5.user_id); // add again
	const expectedError = { error: 'User is already a participant in this chat session' };
	expect(add5Again).toEqual(expectedError);
});

test("Test add user to nonexistent chat session", async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const chatSessionId = -1;
	const result = await addUserToChatSession(chatSessionId, user2.user_id);
	const expectedError = { error: 'Chat session does not exist' };
	expect(result).toEqual(expectedError);
});

test("Test add user to chat session with nonexistent user", async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const chatSessionId = await createChatSession('Group Chat: 2, 3', [user2.user_id, user3.user_id]);
	const result = await addUserToChatSession(chatSessionId, -1); // nonexistent user
	const expectedError = { error: 'User does not exist' };
	expect(result).toEqual(expectedError);
});

test('Test send message', async () => {
	const user3 = await getUserByUsername('user3');
	const user5 = await getUserByUsername('user5');
	const chatSessionId = await createChatSession('Group Chat: 3, 5', [user3.user_id, user5.user_id]);
	const messageText = 'Hello from user3 to user5';
	const result = await sendMessage(chatSessionId, user3.user_id, messageText);
	expect(result).toBe(1);
	const message = await db.send_sql('SELECT * FROM chat_messages WHERE session_id = ? AND user_id = ? AND message_text = ?', [chatSessionId, user3.user_id, messageText]);
	expect(message[0].length).toBe(1);
});

test('Test get messages for chat session', async () => {
	const user3 = await getUserByUsername('user3');
	const user5 = await getUserByUsername('user5');
	const chatSessionId = await createChatSession('Group Chat: 3, 5', [user3.user_id, user5.user_id]);
	let messageText = 'Hello from user3 to user5';
	await sendMessage(chatSessionId, user3.user_id, messageText);
	const messages = await getMessagesForSession(chatSessionId);
	expect(messages).not.toBeNull();
	expect(messages.length).toBe(1);
	expect(messages[0].message_text).toBe(messageText);
});

test('Test remove everyone from chat session', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const user5 = await getUserByUsername('user5');
	const chatSessionId = await createChatSession('Group Chat 0', [user2.user_id, user3.user_id, user5.user_id]);
	await removeUserFromChatSession(chatSessionId, user2.user_id); // remove 2
	const remove2Again = await removeUserFromChatSession(chatSessionId, user2.user_id); // remove again
	const expectedError = { error: 'User is not a participant in this chat session' };
	expect(remove2Again).toEqual(expectedError);
	await removeUserFromChatSession(chatSessionId, user3.user_id); // remove 3
	await removeUserFromChatSession(chatSessionId, user5.user_id); // remove 5
	const result5 = await db.send_sql('SELECT * FROM chat_participants WHERE session_id = ? AND user_id = ?', [chatSessionId, user5.user_id]);
	expect(result5[0].length).toBe(0);
	const result2 = await db.send_sql('SELECT * FROM chat_participants WHERE session_id = ? AND user_id = ?', [chatSessionId, user2.user_id]);
	expect(result2[0].length).toBe(0);
	const result3 = await db.send_sql('SELECT * FROM chat_participants WHERE session_id = ? AND user_id = ?', [chatSessionId, user3.user_id]);
	expect(result3[0].length).toBe(0);
	const sessionRemoved = await db.send_sql('SELECT * FROM chat_sessions WHERE session_id = ?', [chatSessionId]);
	expect(sessionRemoved[0].length).toBe(0);
});

/**
 * Test hashtag recommendations
 */

test('Test add hashtag recommendations', async () => {
	const user2 = await getUserByUsername('user2');
	const user3 = await getUserByUsername('user3');
	const hashtagId = await getHashtagId('#yippie');
	const strength = 0.9;
	const result = await addHashtagRecommendation(user2.user_id, hashtagId, strength);
	expect(result).toBe(1); // 1 row should be inserted

	// Check if the recommendation was added successfully
	const recommendations = await db.send_sql('SELECT * FROM hashtag_recommendations WHERE user_id = ? AND hashtag_id = ?', [user2.user_id, hashtagId]);
	expect(recommendations[0].length).toBe(1);
});

test('Test get top recommended hashtags', async () => {
	const user2 = await getUserByUsername('user2');
	const hashtagId1 = await getHashtagId('#yippie');
	const hashtagId2 = await getHashtagId('#im_hungri');
	const strength1 = 0.9;
	const strength2 = 0.8;
	await addHashtagRecommendation(user2.user_id, hashtagId1, strength1);
	await addHashtagRecommendation(user2.user_id, hashtagId2, strength2);
	const topHashtags = await getTopRecommendedHashtags(user2.user_id, 5);
	expect(topHashtags).not.toBeNull();
	expect(topHashtags.length).toBe(2);
	expect(topHashtags[0].hashtag_id).toBe(hashtagId1);
	expect(topHashtags[0].strength).toBe(strength1);
	expect(topHashtags[1].hashtag_id).toBe(hashtagId2);
	expect(topHashtags[1].strength).toBe(strength2);
});

test('Test delete hashtag recommendation', async () => {
	const user2 = await getUserByUsername('user2');
	const hashtagId = await getHashtagId('#yippie');
	const result = await deleteHashtagRecommendation(user2.user_id, hashtagId);
	expect(result).toBe(1); 

	// Check if the recommendation was deleted successfully
	const recommendations = await db.send_sql('SELECT * FROM hashtag_recommendations WHERE user_id = ? AND hashtag_id = ?', [user2.user_id, hashtagId]);
	expect(recommendations[0].length).toBe(0);
});

/**
 * Shutdown the database connection
 */
afterAll(async () => {
	await db.close();
	await new Promise(resolve => setTimeout(() => resolve(), 50)); // avoid jest open handle error
	console.log('Tests are completed.');
});