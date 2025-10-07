import { useState, useEffect, createContext } from "react";
import { FaRegThumbsUp, FaRegComment } from "react-icons/fa";
import { RxCross1 } from "react-icons/rx";
import { IconContext } from "react-icons/lib";
import { serverUrl } from "../../../config.js";
import axios from "axios";
import Comment from "./Comment.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export const PostContext = createContext(null);

const PostFull = ({
  postId,
  profilePicture,
  postPicture,
  caption,
  username,
  likes,
  liked,
  onClose,
  onToggleLike,
  agoTime,

  likedPost,
  setShowFullPost,
  likePost,
  unlikePost,
  updateLikes,
  onRefreshLikes,
}) => {
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const { userId } = useAuth();

  // fetch top-level comments once
  useEffect(() => {
    getRootComments();
  }, [postId]);

  const getRootComments = async () => {
    const { data } = await axios.get(
      `${serverUrl}/comments/rootComments/${postId}`
    );
    if (data.success) {
      setComments(data.comments.map((c) => c.comment_id));
    }
  };

  //for creating a comment directly under a post
  const createComment = async () => {
    try {
      const createCommentResponse = await axios.post(`${serverUrl}/comments/`, {
        postId: postId,
        userId: userId,
        commentText: comment,
      });
      if (!createCommentResponse.data.success) {
        return;
      }
      await getRootComments();
      setComment("");
    } catch (e) {
      console.log(e);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black opacity-50" onClick={onClose} />

      {/* Modal */}
      <div className="relative flex w-[90%] max-w-4xl h-[90%] bg-white dark:bg-gray-800 border border-neutral-300 dark:border-neutral-700 rounded-lg overflow-hidden">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-2xl text-neutral-300 hover:opacity-70 transition-opacity"
        >
          <RxCross1 />
        </button>

        {/* Left: image & caption */}
        <div className="hidden md:flex md:w-2/3 relative bg-black">
          <img
            src={postPicture}
            alt="full-post"
            className="object-contain w-full h-full"
          />
          <p className="absolute bottom-4 left-4 right-4 text-white text-base">
            {caption}
          </p>
        </div>

        {/* Right: comments & actions */}
        <div className="flex flex-col md:w-1/3 bg-gray-50 dark:bg-gray-700">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-2 border-b border-neutral-200 dark:border-neutral-600">
            <img
              src={profilePicture}
              alt="avatar"
              className="w-8 h-8 rounded-full border-2 border-neutral-300 dark:border-neutral-600"
            />
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {username}
            </h3>
          </div>

          {/* Comments list */}
          <PostContext.Provider value={{ postId }}>
            <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
              {comments.map((cid) => (
                <Comment key={cid} commentId={cid} level={0} />
              ))}
            </div>
          </PostContext.Provider>

          {/* Add Your Comment*/}
          <textarea
            rows={2}
            value={comment}
            placeholder="Add a comment..."
            className="px-2 py-1 border-t-2 border-t-neutral-200 outline-0 resize-none"
            onChange={(e) => {
              setComment(e.target.value);
            }}
          ></textarea>
          <div
            style={{
              color: comment.length > 0 ? "oklch(62.3% 0.214 259.815)" : "gray",
            }}
            className="w-full z-10 mr-3 text-blue-500 
            hover:text-neutral-500 active:text-neutral-400 duration-100 cursor-pointer select-none px-2 pb-1"
            onClick={async () => {
              await createComment();
            }}
            disabled={comment.length == 0}
          >
            Comment
          </div>
          {/* Actions + stats */}
          <div className="px-4 py-2 border-t border-neutral-200 dark:border-neutral-600">
            <div className="flex items-center gap-4">
              <button
                onClick={onToggleLike}
                className={`
                text-2xl
                ${liked ? "text-blue-500" : "text-gray-900 dark:text-gray-100"}
                hover:scale-110 active:scale-95 active:opacity-95 transition-colors

              `}
              >
                <FaRegThumbsUp />
              </button>
              <span className="ml-auto text-sm font-medium text-gray-900 dark:text-gray-100">
                {likes} likes
              </span>
            </div>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {agoTime}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostFull;
