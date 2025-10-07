import { useState, useEffect } from "react";
import { FaRegThumbsUp, FaRegComment } from "react-icons/fa";
import PostFull from "./PostFull.jsx";
import { serverUrl, defaultImageUrl } from "../../../config.js";
import axios from "axios";
import { updateAgoTime } from "../../../helper.js";
import Avatar from "../ui/Avatar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const Post = ({ postId }) => {
  const [username, setUsername] = useState("");
  const [profilePicture, setProfilePicture] = useState(defaultImageUrl);
  const [postPicture, setPostPicture] = useState(
    "https://upload.wikimedia.org/wikipedia/commons/5/50/Black_colour.jpg"
  );
  const [caption, setCaption] = useState("");
  const [agoTime, setAgoTime] = useState("0s");
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const { userId } = useAuth();
  useEffect(() => {
    
    const updateLiked = async () => {
      try {
        const { data: likedRes } = await axios.get(
          `${serverUrl}/likes/liked/${userId}/${postId}`
        );
        setLiked(!!(likedRes.success && likedRes.result));
      } catch (e) {
        console.error("Error loading post:", e);
      }
    };

    const getPostData = async () => {
      try {
        const { data: postRes } = await axios.get(
          `${serverUrl}/posts/post/${postId}`
        );
        if (!postRes.success) return;
        const post = postRes.post;

        const posterId = post.user_id;
        const { data: userRes } = await axios.get(
          `${serverUrl}/users/id/${posterId}`
        );
        if (!userRes.success) return;

        const user = userRes.user;
        setUsername(user.username);
        setProfilePicture(user.profile_photo_url || defaultImageUrl);
        setPostPicture(post.image_url);
        setCaption(post.caption);

        const ts = new Date(post.timestamp);
        updateAgoTime(ts, setAgoTime);

        await updateLiked();
        await updateLikes();
      } catch (e) {
        console.log(e);
      }
    };

    getPostData();
  }, [postId]);

  const updateLikes = async () => {
    const { data } = await axios.get(`${serverUrl}/likes/count/${postId}`);
    if (data.success) setLikes(data.likes);
  };

  const toggleLike = async () => {
    try {
      const url = liked ? "/likes/unlike" : "/likes/like";
      await axios.post(`${serverUrl}${url}`, { userId, postId });
      setLiked(!liked);
      await updateLikes();
    } catch (e) {
      console.error("Like error:", e);
    }
  };

  return (
    <div
      className="
    w-full mb-6 bg-white dark:bg-gray-800 border 
    border-neutral-300 dark:border-neutral-700 
    rounded-lg overflow-hidden"
    >
      <div
        className="
        flex items-center 
        gap-3 px-4 py-2 
        bg-gray-50 dark:bg-gray-700"
      >
        <Avatar src={profilePicture} size={35} />
        <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100 cursor-pointer">
          {username}
        </h2>
        <span className="ml-auto text-sm text-neutral-500 dark:text-neutral-400">
          • {agoTime}
        </span>
      </div>

      {/* Post Image */}
      <img
        src={postPicture}
        alt="Post Image"
        className="w-full max-h-96 object-cover"
      />
      {/* Caption */}
      <div className="px-4 py-2 text-gray-900 dark:text-gray-100">
        {caption}
      </div>

      {/* Interaction Options */}
      <div className="flex items-center gap-4 px-4 py-2 bg-gray-50 dark:bg-gray-700">
        {/* Like */}
        <button
          onClick={toggleLike}
          className={`
            text-2xl hover:scale-110 active:scale-95 active:opacity-95 transition-colors
            ${liked ? "text-blue-500" : "text-gray-900 dark:text-gray-100"}`}
        >
          <FaRegThumbsUp />
        </button>

        {/* Comment */}
        <button
          onClick={() => setShowFull(true)}
          className="text-2xl hover:scale-110 active:scale-95 text-gray-900 dark:text-gray-100 hover:text-indigo-500 transition-colors"
        >
          <FaRegComment />
        </button>
        <span className="ml-auto text-sm font-medium text-gray-900 dark:text-gray-100">
          {likes} likes
        </span>
      </div>

      {/* Full Post (with more details and comments) */}
      {showFull && (
        <PostFull
          postId={postId}
          profilePicture={profilePicture}
          postPicture={postPicture}
          caption={caption}
          username={username}
          likes={likes}
          liked={liked}
          agoTime={agoTime}
          onClose={() => setShowFull(false)}
          onToggleLike={toggleLike}
          onRefreshLikes={updateLikes}
        />
      )}
    </div>
  );
};

export default Post;
