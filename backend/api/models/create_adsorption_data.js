import { get_db_connection, set_db_connection, RelationalDB } from './rdbms.js';
import { checkUserExists, createUser, getUserByUsername, getUserById, updateUser, deleteUser } from './queries/users.js';
import { createPost, getPostById } from './queries/posts.js';
import { createComment, getCommentById, getCommentsByPostId } from './queries/comments.js';
import { likePost, unlikePost, getNumLikesPost } from './queries/likes.js';
import { getHashtagId, getHashtagText, addUserHashtag, deleteUserHashtag, getUserHashtags, getTopHashtags, createHashtag } from './queries/hashtags.js';
import { addFriend, removeFriend } from './queries/friends.js';
import { addPostRecommendation, deletePostRecommendation, getPostRecommendations } from './queries/recommendation.js';
import { createChatSession, addUserToChatSession, removeUserFromChatSession, sendMessage, getMessagesForSession } from './queries/chat.js';
import { hashPassword } from '../helper.js';
const db = get_db_connection();

const colors = [
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Red_Color.jpg/1536px-Red_Color.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/ee/Color-orange.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Solid_yellow.svg/2048px-Solid_yellow.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Solid_green.svg/2048px-Solid_green.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Solid_blue.svg/2048px-Solid_blue.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Solid_purple.svg/2048px-Solid_purple.svg.png",
]

const images = [
    "https://natureconservancy-h.assetsadobe.com/is/image/content/dam/tnc/nature/en/photos/z/u/Zugpsitze_mountain.jpg?crop=0%2C214%2C3008%2C1579&wid=1200&hei=630&scl=2.506666666666667",
    "https://corporate.walmart.com/content/corporate/en_us/purpose/sustainability/planet/nature/jcr:content/par/image_2_0.img.png/1693432526985.png",
    "https://images.squarespace-cdn.com/content/v1/607f89e638219e13eee71b1e/1684821560422-SD5V37BAG28BURTLIXUQ/michael-sum-LEpfefQf4rU-unsplash.jpg?format=2500w",
    "https://hips.hearstapps.com/hmg-prod/images/gettyimages-180680638-676f621f720bc.jpg?crop=1xw:0.84375xh;0,0.118xh&resize=1200:*",
    "https://www.millertanner.com/wp-content/uploads/2022/05/shutterstock_1908799612.jpg",
]

const profilePictures = [
    "https://cdn3.iconfinder.com/data/icons/avatars-15/64/_Ninja-2-1024.png",
    "https://newprofilepic.photo-cdn.net//assets/images/article/profile.jpg?90af0c8",
    "https://cdn11.bigcommerce.com/s-lzx6le/images/stencil/1280x1280/products/1241/2902/167398L__04164.1557610883.jpg?c=2",
    "https://www.pennington.com/-/media/Project/OneWeb/Pennington/Images/blog/seed/10-Surprising-Facts-About-Grass/grass_10surprising_header.jpg?h=480&iar=0&w=1140&hash=52D3C55DD9AEDEC3AE5D90AC0599EF8D",
    "https://i.guim.co.uk/img/media/67944850a1b5ebd6a0fba9e3528d448ebe360c60/359_0_2469_1482/master/2469.jpg?width=1300&dpr=2&s=none&crop=none"
]

const randomLinks = [
    "https://www.google.com/",
    "https://www.facebook.com/",
    "https://www.instagram.com/"
]

const randomUsernames = [
    "DestroyerBeastGod",
    "CrabbyCrusher",
    "BingeWatcher",
    "wishnurse",
    "moochamilk",
    "bee",
    "AweKayak",
    "TipsyPonytail",
    "MinionCup",
    "citrus",
    "bucket"
]

async function createData() {
    try {
        const sample_db = await db.connect();

        //first delete from tables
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

        const totalUsers = 10;
        const minFriends = 3;
        const postsToUsersRatio = 3;
        const hashtagsToPostsRatio = 2;

        const totalPosts = postsToUsersRatio * totalUsers;
        const totalHashtags = hashtagsToPostsRatio * totalPosts;

        const commentToPostRatio = 3;
        const totalComments = commentToPostRatio * totalPosts;

        const repliesToCommentRatio = 3;
        const totalReplies = repliesToCommentRatio * totalComments;

        let userIds = [];
        let postIds = [];
        let comments = new Map();
        let repliesIds = [];
        let hashtagIds = [];
        let randomHashtags = new Set();
        let alphanumericCharacters = [];

        /**
         * Populate the acceptable hashtag characters
         */
        //Uppercase Characters
        for (let i = 65; i <= 90; i++) {
            alphanumericCharacters.push(String.fromCharCode(i));
        }

        //Lowercase Characters
        for (let i = 97; i <= 122; i++) {
            alphanumericCharacters.push(String.fromCharCode(i));
        }

        //Numbers (add twice to increase weight)
        for (let i = 48; i <= 57; i++) {
            alphanumericCharacters.push(String.fromCharCode(i));
            alphanumericCharacters.push(String.fromCharCode(i));
        }

        //add users
        for (let i = 1; i <= totalUsers; i++) {
            let randomUsername = `${randomUsernames[Math.floor(Math.random() * randomUsernames.length)]}${Math.floor(Math.random() * 700) + 300}`
            const userData = {
                username: randomUsername,
                password_hash: await hashPassword("1234", 10),
                first_name: `adsorption-first${i}`,
                last_name: `adsorption-last${i}`,
                birthday: '2000-01-01',
                affiliation: 'upenn',
                email: `test${i}@gmail.com`,
                profile_photo_url: profilePictures[(i - 1) % profilePictures.length]
            }
            await createUser(userData);
            const user = await getUserByUsername(randomUsername);
            userIds.push(user.user_id);
        }
        console.log("Created all users");

        //add friendships randomly
        const randomFriendshipCount = Math.floor(Math.random() * Math.floor(totalUsers / 4)) + minFriends;
        for (let i = 0; i < randomFriendshipCount; i++) {
            let userId1 = userIds[Math.floor(Math.random() * userIds.length)];
            let userId2 = userIds[Math.floor(Math.random() * userIds.length)];

            //make sure userId1 and userId2 are not the same
            while (userId2 == userId1) {
                userId2 = userIds[Math.floor(Math.random() * userIds.length)];
            }
            const addFriendResponse = await addFriend(userId1, userId2);

            //if friendship already exists, do not count this iteration
            if (addFriendResponse.error) {
                i--;
            }
        }

        //have first user be friends with everybody
        for (let i = 1; i < totalUsers; i++) {
            await addFriend(userIds[0], userIds[i]);
        }

        console.log("Added all friendships");

        /**
         * Populate an array of hashtags to randomly input into captions.
         */
        const hashtagLengthLowerBound = 3;
        const hashtagLengthUpperBound = 8;
        while (randomHashtags.size < totalHashtags) {
            let hashtag = "";
            while (hashtag == "" || randomHashtags.has(hashtag)) {
                hashtag = "#";
                const hashtagLength = Math.floor(
                    Math.random() * (hashtagLengthUpperBound - hashtagLengthLowerBound)
                ) + hashtagLengthLowerBound;

                for (let k = 0; k < hashtagLength; k++) {
                    const randomChar = alphanumericCharacters[Math.floor(Math.random() * alphanumericCharacters.length)];
                    hashtag += randomChar;
                }
            }

            randomHashtags.add(hashtag);
        }

        const hashtagArray = Array.from(randomHashtags);

        console.log("Created hashtagArray");

        /** ADDING User Hashtags
         * 
         */

        //first populate hashtagIds

        for (let i = 0; i < hashtagArray.length; i++) {
            await createHashtag(hashtagArray[i]);
            const hashtagId = await getHashtagId(hashtagArray[i]);
            hashtagIds.push(hashtagId);
        }
        console.log("Populated hashtagIds");

        const userHashtagLowerBoundFactor = 0.5;
        const userHashtagUpperBoundFactor = 0.20;
        for (let i = 0; i < totalUsers; i++) {
            const userId = userIds[i];
            const numberOfHashtags = Math.floor(
                Math.random() * (
                    randomHashtags.size * (userHashtagUpperBoundFactor - userHashtagLowerBoundFactor)
                ) + randomHashtags.size * userHashtagLowerBoundFactor
            );

            for (let j = 0; j < numberOfHashtags; j++) {
                const hashtagId = hashtagIds[Math.floor(Math.random() * hashtagIds.length)];
                const userHashtagResponse = await addUserHashtag(userId, hashtagId);
                if (userHashtagResponse.error) {
                    j--;
                }
            }
        }

        //have one user add all hashtags
        for (let i = 0; i < hashtagIds.length; i++) {
            await addUserHashtag(userIds[0], hashtagIds[i]);
        }

        console.log("Added all user hashtags")

        /** ADDING POSTS
         * Adsorption of user labels is based on the idea that
         * there are way more posts/hashtags than users. Add hashtags based
         * on a distribution, where 0 hashtags is half as likely as having
         * between 1 - 5 hashtags.
         */
        const hashtagsCountDistribution = [0, 0, 0, 0, 0, 1, 2, 3, 4, 5];
        for (let i = 0; i < totalPosts; i++) {
            const userId = userIds[Math.floor(Math.random() * userIds.length)];
            let caption = `This is an adsorption post ${i + 1}.`;
            const imageUrl = images[i % images.length];

            const hashtagsCount = hashtagsCountDistribution[Math.floor(Math.random() * hashtagsCountDistribution.length)];
            for (let j = 0; j < hashtagsCount; j++) {
                const hashtag = hashtagArray[Math.floor(Math.random() * hashtagArray.length)];
                caption += ` ${hashtag}`;
            }

            let postId = await createPost(userId, caption, imageUrl);
            postIds.push(postId);
        }


        /**
         * Have a few users make many posts to simulate popularity.
         * Let the amount of frequent posters be 5 percent of the totalUsers but at least 3,
         * and also at most the total number of users. Also have them all use the same hashtag.
         */
        const frequentPostersCount = Math.min(Math.max(3, Math.floor(0.05 * totalUsers)), totalUsers);
        const lowerBoundFactor = 0.25;
        const upperBoundFactor = 0.75;
        const frequentPosterIds = new Set();
        const sharedHashtag = "#sharedHashtag"
        await createHashtag(sharedHashtag); //already in a try block

        for (let i = 0; i < frequentPostersCount; i++) {
            //Set a random number of posts between lowerBoundFactor * totalPosts (inclusive) and upperBoundFactor * totalPosts (exlusive)
            const numberOfPosts = Math.floor(
                Math.random() * (
                    totalPosts * (upperBoundFactor - lowerBoundFactor)
                ) + totalPosts * lowerBoundFactor
            );

            //take a random user that is not in the set of frequentPosterIds already
            //allow the first user to be one of such frequent posters
            let posterId;
            if (i == 0) {
                posterId = userIds[0];
            } else {
                posterId = userIds[Math.floor(Math.random() * userIds.length)];
            }

            while (frequentPosterIds.has(posterId)) {
                posterId = userIds[Math.floor(Math.random() * userIds.length)];
            }
            frequentPosterIds.add(posterId);

            let caption = `This is one of many posts from user ${posterId}.`;

            const randomLink = randomLinks[Math.floor(Math.random() * randomLinks.length)];
            caption += ` ${randomLink}`;

            const hashtagsCount = hashtagsCountDistribution[Math.floor(Math.random() * hashtagsCountDistribution.length)];
            for (let j = 0; j < hashtagsCount; j++) {
                const hashtag = hashtagArray[Math.floor(Math.random() * hashtagArray.length)];
                caption += ` ${hashtag}`;
            }

            caption += ` ${sharedHashtag}`;

            for (let j = 0; j < numberOfPosts; j++) {
                await createPost(posterId, caption, images[0]);
            }
        }
        console.log("Created all posts");


        /**
         * Add likes
         */
        const usersLikingPostsLowerBoundFactor = 0.50;
        const usersLikingPostsUpperBoundFactor = 0.95;
        const usersLikingPosts = Math.floor(
            Math.random() * (
                totalUsers * (usersLikingPostsUpperBoundFactor - usersLikingPostsLowerBoundFactor)
            ) + totalUsers * userHashtagLowerBoundFactor
        );
        const usersLiking = new Set();

        for (let i = 0; i < usersLikingPosts; i++) {
            const likedPostsLowerBoundFactor = 0.25;
            const likedPostsUpperBoundFactor = 0.75;
            const likedPostsCount = Math.floor(
                Math.random() * (
                    totalPosts * (likedPostsUpperBoundFactor - likedPostsLowerBoundFactor)
                ) + totalPosts * likedPostsLowerBoundFactor
            );

            //select random user
            let user = userIds[Math.floor(Math.random() * userIds.length)];
            while (usersLiking.has(user)) {
                user = userIds[Math.floor(Math.random() * userIds.length)];
            }
            usersLiking.add(user);

            //like a random number of posts
            const likedPosts = new Set();
            for (let j = 0; j < likedPostsCount; j++) {
                let randomPost = postIds[Math.floor(Math.random() * postIds.length)];
                while (likedPosts.has(randomPost)) {
                    randomPost = postIds[Math.floor(Math.random() * postIds.length)];
                }
                likedPosts.add(randomPost);

                await likePost(randomPost, user);
            }
        }
        console.log("Finished liking posts.");

        /**
         * Add Comments (without parents)
         */
        for (let i = 0; i < totalComments; i++) {
            //select random user and post
            let userId = userIds[Math.floor(Math.random() * userIds.length)];
            let postId = postIds[Math.floor(Math.random() * postIds.length)];

            let commentText = `This is a comment. `;
            let commentLength = Math.floor(Math.random() * 15) + 10;
            for (let j = 0; j < commentLength; j++) {
                let randomChar = alphanumericCharacters[Math.floor(Math.random() * alphanumericCharacters.length)];
                commentText += randomChar;
            }
            //console.log(postId, userId, commentText);
            let commentId = await createComment(postId, userId, commentText, null);
            if (!comments.has(postId)) {
                comments.set(postId, []);
            }
            comments.get(postId).push(commentId);
        }
        console.log("Finished creating root comments (without parents).");
        //console.log(comments);
        /**
         * Add replies
         */
        for (let i = 0; i < totalReplies; i++) {
            //select random comment (or reply) to add the reply
            let userId = userIds[Math.floor(Math.random() * userIds.length)];
            let postId = postIds[Math.floor(Math.random() * postIds.length)];
            while (!comments.get(postId)) {
                postId = postIds[Math.floor(Math.random() * postIds.length)];
            }
            let commentArr = comments.get(postId);

            let commentId = commentArr[Math.floor(Math.random() * commentArr.length)];

            //continue here
            let replyText = `This is a reply to comment ${commentId}. `;
            let replyLength = Math.floor(Math.random() * 15) + 10;
            for (let j = 0; j < replyLength; j++) {
                let randomChar = alphanumericCharacters[Math.floor(Math.random() * alphanumericCharacters.length)];
                replyText += randomChar;
            }

            let replyId = await createComment(postId, userId, replyText, commentId);
            comments.get(postId).push(replyId);
        }
        console.log("Finished adding replies.");

        console.log("Finished adding data for adsorption testing.");

    } catch (e) {
        console.log(e);
    } finally {
        await db.close();
    }
}

createData();