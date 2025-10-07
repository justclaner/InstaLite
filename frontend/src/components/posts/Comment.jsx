import { useState, useEffect, useContext } from "react";
import { TiArrowSortedDown, TiArrowSortedUp } from "react-icons/ti";
import { serverUrl, defaultImageUrl } from "../../../config";
import { updateAgoTime } from "../../../helper";
import axios from "axios";
import { PostContext } from "./PostFull.jsx";
import Avatar from "../ui/Avatar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";


const Comment = ({ commentId, level }) => {
  const [avatar, setAvatar] = useState(defaultImageUrl);
  const [username, setUsername] = useState("");
  const [text, setText] = useState("");
  const [agoTime, setAgoTime] = useState("");
  const [children, setChildren] = useState([]);
  const [showReplies, setShowReplies] = useState(false);
  const [replyMode, setReplyMode] = useState();
  const [replyText, setReplyText] = useState("");
  const { userId } = useAuth();

  const { postId } = useContext(PostContext);

  useEffect(() => {
    const getCommentData = async () => {
      try {
        const { data: comData } = await axios.get(
          `${serverUrl}/comments/comment/${commentId}`
        );
        if (!comData.success) return;
        const comment = comData.comment;

        const { data: userData } = await axios.get(
          `${serverUrl}/users/id/${comment.user_id}`
        );
        if (!userData.success) return;

        const user = userData.user;
        setUsername(user.username);
        setAvatar(user.profile_photo_url);
        setText(comment.comment_text);
        const timestamp = new Date(comment.timestamp);
        updateAgoTime(timestamp, setAgoTime);
        await getReplies();
      } catch (e) {
        console.error("Comment load error:", e);
      }
    };

    getCommentData();
    getReplies();
  }, [commentId]);

  const getReplies = async () => {
    try {
      const { data: replyData } = await axios.get(
        `${serverUrl}/comments/replies/${commentId}`
      );
      if (!replyData.success) return;

      const replies = replyData.replies;
      setChildren(replies.map((r) => r.comment_id));
    } catch (e) {
      console.error("Reply load error:", e);
    }
  };


  const submitReply = async () => {
    if (!replyText.trim()) return;
    try {
      const { data: createData } = await axios.post(`${serverUrl}/comments/`, {
        postId,
        userId,
        commentText: replyText,
        parentCommentId: commentId,
      });
      if (!createData.success) return;

      setReplyText("");
      setReplyMode(false);
      getReplies();
    } catch (e) {
      console.error("Reply error:", e);
    }
  };

  return (
    <div
      className={`flex flex-col ${
        level > 0 ? "pl-6" : ""
      }`}
    >
      <div className="flex items-start gap-3 px-4 py-2 bg-white dark:bg-gray-800 border border-transparent border-b-neutral-200 dark:border-b-neutral-700">
        <Avatar src={avatar} />
        <div className="flex-1">
          <p className="text-sm">
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {username}
            </span>{" "}
            {text}
          </p>
          <div className="mt-1 flex items-center gap-4 text-sm text-neutral-500 dark:text-neutral-400">
            <span>{agoTime}</span>
            <button
              onClick={() => setReplyMode((v) => !v)}
              className="hover:opacity-75 transition-opacity"
            >
              Reply
            </button>
            {children.length > 0 && (
              <button
                onClick={() => setShowReplies((v) => !v)}
                className="flex items-center gap-1 hover:opacity-75 transition-opacity"
              >
                {showReplies ? (
                  <TiArrowSortedUp />
                ) : (
                  <TiArrowSortedDown />
                )}
                {children.length}
              </button>
            )}
          </div>

          {/* reply input */}
          {replyMode && (
            <div className="mt-2">
              <textarea
                rows={2}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 resize-none"
                placeholder="Write a reply…"
              />
              <div className="mt-1 flex justify-end gap-4">
                <button
                  onClick={() => setReplyMode(false)}
                  className="text-sm text-neutral-500 hover:opacity-75"
                >
                  Cancel
                </button>
                <button
                  onClick={submitReply}
                  disabled={!replyText.trim()}
                  className={`text-sm font-medium ${
                    replyText.trim()
                      ? "text-blue-500 hover:text-blue-600"
                      : "text-neutral-400 cursor-not-allowed"
                  }`}
                >
                  Reply
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* nested replies */}
      {showReplies &&
        children.map((cid) => (
          <Comment
            key={cid}
            commentId={cid}
            level={Math.min(level + 1, 3)}
          />
        ))}
    </div>

  );
};

export default Comment;
