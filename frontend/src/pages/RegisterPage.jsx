import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router";
import { serverUrl, defaultImageUrl } from "../../config.js";

const RegisterPage = () => {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [affiliation, setAffiliation] = useState("");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [birthday, setBirthday] = useState("");
  
  const [profileUrl, setProfileUrl] = useState(defaultImageUrl);
  const [uploading, setUploading]     = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef();

  const uploadImage = async (file) => {
    const form = new FormData();
    form.append("image", file);
    setUploading(true);
    try {
      const { data } = await axios.post(`${serverUrl}/images/upload`, form, 
        {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      }
    );
    setProfileUrl(data.imageUrl);
    } catch (e) {
      console.error("Upload failed", e);
      setError("Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const missing = [];
    if (!firstName.trim())     missing.push("First Name");
    if (!lastName.trim())      missing.push("Last Name");
    if (!email.trim())         missing.push("Email");
    if (!affiliation.trim())   missing.push("Affiliation");
    if (!birthday)             missing.push("Birthday");
    if (!username.trim())      missing.push("Username");
    if (!password)             missing.push("Password");
    if (!confirmPassword)      missing.push("Password Confirmation");

    if (missing.length) {
      setError(`Please fill the following fields: \n${missing.join(", ")}.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const userData = {
        username: username,
        password,
        first_name: firstName,
        last_name: lastName,
        birthday,
        affiliation,
        email,
        profile_photo_url: profileUrl,
      };

      await axios.post(
        `${serverUrl}/users/`,
        userData,
        { withCredentials: true }
      );
      navigate("/login");
    } catch (e) {
      console.error(e);
      setError("Registration failed. Try again.");
    }


  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
       <div className="w-full max-w-lg bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg">
       <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100 text-center">
          Create Your InstaLite Account
        </h2>

        <form className="space-y-6" onSubmit={handleSubmit}>
          
          {/* Profile Photo */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <img
                src={profileUrl}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover border-2 border-gray-300 dark:border-gray-700"
              />
              {uploading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full">
                  <span className="text-white text-sm">Uploading…</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current.click()}
              className="
                px-4 py-2 bg-blue-600 text-white rounded-md
                hover:bg-blue-700 active:bg-blue-800
                focus:outline-none focus:ring-2 focus:ring-blue-400
              "
            >
              {uploading ? "Uploading…" : "Choose Photo"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => uploadImage(e.target.files[0])}
            />
          </div>

          {/* Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="
                w-full px-4 py-2 border border-gray-300 rounded-md
                bg-gray-50 text-gray-900
                dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                focus:outline-none focus:ring-2 focus:ring-blue-500
              "
            />
            <input
              type="text"
              placeholder="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="
                w-full px-4 py-2 border border-gray-300 rounded-md
                bg-gray-50 text-gray-900
                dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                focus:outline-none focus:ring-2 focus:ring-blue-500
              "
            />
          </div>

          {/* Email & Affiliation */}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="
              w-full px-4 py-2 border border-gray-300 rounded-md
              bg-gray-50 text-gray-900
              dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-blue-500
            "
          />
          <input
            type="text"
            placeholder="Affiliation"
            value={affiliation}
            onChange={(e) => setAffiliation(e.target.value)}
            className="
              w-full px-4 py-2 border border-gray-300 rounded-md
              bg-gray-50 text-gray-900
              dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-blue-500
            "
          />

          {/* Birthday */}
          <label className="block text-gray-700 dark:text-gray-300">
            Birthday
          </label>
          <input
            type="date"
            max={new Date().toISOString().split("T")[0]}
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
            className="
              w-full px-4 py-2 border border-gray-300 rounded-md
              bg-gray-50 text-gray-900
              dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-blue-500
            "
          />

          {/* Username */}
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="
              w-full px-4 py-2 border border-gray-300 rounded-md
              bg-gray-50 text-gray-900
              dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-blue-500
            "
          />

          {/* Passwords */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="
                w-full px-4 py-2 border border-gray-300 rounded-md
                bg-gray-50 text-gray-900
                dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                focus:outline-none focus:ring-2 focus:ring-blue-500
              "
            />
            <input
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="
                w-full px-4 py-2 border border-gray-300 rounded-md
                bg-gray-50 text-gray-900
                dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
                focus:outline-none focus:ring-2 focus:ring-blue-500
              "
            />
          </div>

          {/* Error */}
          {error && (
            <p className="text-red-600 dark:text-red-400 text-center text-sm">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="
              w-full py-2 bg-green-600 text-white rounded-md
              hover:bg-green-700 active:bg-green-800
              focus:outline-none focus:ring-2 focus:ring-green-400
            "
          >
            Create Account
          </button>

          {/* Already have account */}
          <p className="text-center text-sm text-gray-700 dark:text-gray-300">
            Already have an account?{" "}
            <button
              onClick={() => navigate("/login")}
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Sign in
            </button>
          </p>
        </form>


       </div>
    </div>
  );
};

export default RegisterPage;
