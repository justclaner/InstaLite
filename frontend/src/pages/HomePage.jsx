import { useState, useEffect, useRef, useCallback } from "react";
// import { useParams } from "react-router-dom";
import NavigationHud from "../components/ui/NavigationHud.jsx";
import Post from "../components/posts/Post.jsx";
import MakePost from "../components/posts/MakePost.jsx";
import { serverUrl } from "../../config.js";
import axios from "axios";
import { useAuth } from '../context/AuthContext.jsx';

const BATCH_SIZE = 10;

const HomePage = () => {
  const [isMakingPost, setIsMakingPost] = useState(false);
  const [postIds, setPostIds] = useState([]);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [hasMore, setHasMore] = useState(true);
  const loader = useRef(null);
  const { userId } = useAuth();

  useEffect(() => {

    const getPostsData = async () => {
      try {
        const response = await axios.get(`${serverUrl}/recommendations/post/${userId}`);
        //console.log(response);
        if (response.data.success) {
          setPostIds(response.data.post_recommendations.map(p => p.post_id));
        }
      } catch (e) {
        console.error(e);
      }
    }

    getPostsData();
  }, []);

  const handleObserver = useCallback((entries) => {
    if (entries[0].isIntersecting && hasMore) {
      setVisibleCount(prev => {
        const next = prev + BATCH_SIZE;
        if (next >= postIds.length) {
          setHasMore(false);
          return postIds.length;
        }
        return next;
      });
    }
  }, [hasMore, postIds.length]);

  useEffect(() => {
    const option = { root: null, rootMargin: "20px", threshold: 1.0 };
    const observer = new IntersectionObserver(handleObserver, option);
    if (loader.current) observer.observe(loader.current);
    return () => observer.disconnect();
  }, [handleObserver]);

  return (
    <div className="bg-gray-50 dark:bg-gray-800 min-h-screen overscroll-contain text-gray-900 dark:text-gray-100">
      <div className="mb-[60px]"> <NavigationHud /> </div>

      {/* Left Sidebar */}
      <div className="fixed top-[60px] bottom-0 w-[20%] bg-white dark:bg-gray-900 border-2 flex flex-col items-center gap-2 p-2">
        <button
          className="text-xl px-2 py-1 rounded-xl border-2 w-[90%] 
          shadow-md shadow-black bg-white dark:bg-gray-700 hover:bg-neutral-300 active:bg-neutral-200"
          onClick={() => { setIsMakingPost(true); }} >
          Make Post
        </button>
      </div>

      {/* Post */}
      <div className="mx-auto border-2 w-[50%] overscroll-none z-10 bg-white dark:bg-gray-900">
        {postIds.map((id) => (
          <Post postId={id} key={id} />
        ))}

        {/* loader element */}
        {hasMore && (
          <div ref={loader} className="py-4 text-center">
            Loading more…
          </div>
        )}
      </div>

      {/* Make Post */}
      {isMakingPost && <MakePost setIsMakingPost={setIsMakingPost} />}
    </div>
  );
};

export default HomePage;
