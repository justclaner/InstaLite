import { useState, useRef, useCallback } from "react";
import { RxCross1 } from "react-icons/rx";
import { FaSpinner } from "react-icons/fa";
import axios from "axios";
import { serverUrl } from "../../../config.js";
import { useAuth } from "../../context/AuthContext.jsx";

const MakePost = ({ setIsMakingPost }) => {
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef();
    const { userId } = useAuth();

  const reset = () => {
    setImageUrl("");
    setCaption("");
    setError("");
    setIsLoading(false);
  };

  const closeModal = () => {
    reset();
    setIsMakingPost(false);
  };

  const uploadImage = useCallback(
    async (file) => {
      if (!file || !["image/jpeg", "image/png"].includes(file.type)) {
        return setError("Only JPEG or PNG images allowed.");
      }
      setError("");
      setIsLoading(true);

      try {
        const form = new FormData();
        form.append("image", file);

        const { data } = await axios.post(`${serverUrl}/images/upload`, form, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        await new Promise(r => setTimeout(r, 2000));

        setImageUrl(data.imageUrl);
      } catch (e) {
        console.error("Upload failed:", e);
        setError("Image upload failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const onDrop = (e) => {
    e.preventDefault();
    uploadImage(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!imageUrl) return setError("Please upload an image first.");
    setError("");
    setIsLoading(true);

    try {
      const { data } = await axios.post(
        `${serverUrl}/posts`,
        { userId, caption, imageUrl });

      if (data.success) {
        console.log("Post is created!", data);
        closeModal();
      } else {
        setError(data.message || "Failed to create post.");
      }
    } catch (e) {
      console.error("Post creation failed:", e);
      setError("Failed to create post. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (

    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-70"
        onClick={closeModal}
      />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <div className="relative w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          {/* Close */}
          <button
            onClick={closeModal}
            className="absolute top-3 right-3 text-2xl text-neutral-400 hover:opacity-70"
          >
            <RxCross1 />
          </button>

          <div className="flex flex-col gap-4 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Create New Post
            </h2>

            {/* Image Upload / Preview */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              className={`
                relative flex items-center justify-center
                w-full h-48 border-2 border-dashed rounded-lg
                ${imageUrl
                  ? "border-transparent"
                  : "border-neutral-300 dark:border-neutral-600"}
                ${imageUrl ? "" : "hover:border-indigo-400 dark:hover:border-indigo-300"}
                transition-colors
                bg-gray-50 dark:bg-gray-700
              `}
            >
              {!imageUrl ? (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => uploadImage(e.target.files[0])}
                  />
                  <button
                    onClick={() => fileInputRef.current.click()}
                    disabled={isLoading}
                    className="
                      px-4 py-2 rounded-md
                      bg-indigo-500 hover:bg-indigo-600
                      text-white font-medium
                      transition-colors
                      disabled:opacity-50 disabled:cursor-not-allowed
                    "
                  >
                    {isLoading ? (
                      <FaSpinner className="animate-spin" />
                    ) : (
                      "Select Image"
                    )}
                  </button>
                </>
              ) : (
                <img
                  src={imageUrl}
                  alt="preview"
                  className="absolute inset-0 w-full h-full object-cover rounded-lg"
                />
              )}
            </div>

            {/* Caption */}
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption..."
              className="
                w-full px-3 py-2 border rounded-lg
                border-neutral-300 dark:border-neutral-600
                bg-white dark:bg-gray-700
                text-gray-900 dark:text-gray-100
                focus:outline-none focus:ring-2 focus:ring-indigo-400
                transition-colors
                resize-none
              "
            />

            {/* Error */}
            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={isLoading || !imageUrl}
              className="
                w-full px-4 py-2 rounded-md
                bg-indigo-500 hover:bg-indigo-600
                text-white font-medium
                transition-colors
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              {isLoading ? <FaSpinner className="animate-spin" /> : "Post"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default MakePost;
