import { useState, useRef } from "react";
import { useNavigate } from "react-router";
import axios from "axios";
import { serverUrl } from "../../config.js";
import { useAuth } from '../context/AuthContext.jsx';

const LoginPage = () => {
  const navigate = useNavigate();

  // “identifier” can be username or numeric ID
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const idRef = useRef(null);
  const pwRef = useRef(null);

  const { login } = useAuth();
  
  const logUser = async () => {
    // blur fields
    idRef.current?.blur();
    pwRef.current?.blur();

    // validation
    if (!identifier.trim() || !password.trim()) {
      setError("Username/ID and password are required!");
      return;
    }

    // build payload
    const maybeId = parseInt(identifier, 10);
    const authPayload = { password };
    if (!isNaN(maybeId)) {
      authPayload.userId = maybeId;
    } else {
      authPayload.username = identifier.trim();
    }

    try {
      const { data } = await axios.post(
        `${serverUrl}/users/auth`,
        authPayload,
        { 
          withCredentials: true,
          headers: {
            "Content-Type": "application/json"
          }
        },
      );

      if (!data.success) {
        setError("Incorrect credentials!");
        setIdentifier("");
        setPassword("");
        return;
      }

      // use server‐returned ID to ensure alignment
      const userId = data.user?.user_id;
      login(userId);

      if (userId) {
        sessionStorage.setItem("userId", userId);
      } else {
        console.warn("Auth succeeded but no user_id returned");
      }

      navigate("/home");
    } catch (e) {
      console.error("Login error:", e);
      setError("Something went wrong. Please try again later.");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 px-4">

      {/* Background image */}
      <img
        src="https://images.alphacoders.com/533/thumb-1920-533936.jpg"
        className="absolute inset-0 w-full h-full object-cover opacity-70"
      />

      <div className="relative z-10 w-full max-w-md bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg">

        {/* Title */}
        <h1 className="relative z-10 w-full text-3xl font-bold text-center text-gray-900 dark:text-gray-100 mb-6">
          InstaLite - Jokr
        </h1>
        <div className="space-y-4">

          {/* Username */}
          <input
            ref={idRef}
            type="text"
            placeholder="Username or ID"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && logUser()}
            className="
              w-full px-4 py-2 border border-gray-300 rounded-md
              bg-gray-50 text-gray-900
              dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-blue-500
            "
          />

          {/* Password */}
          <input
            ref={pwRef}
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && logUser()}
            className="
              w-full px-4 py-2 border border-gray-300 rounded-md
              bg-gray-50 text-gray-900
              dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-blue-500
            "
          />

          {/* Submit Button */}
          <button
            onClick={logUser}
            className="
              w-full py-2 bg-blue-600 text-white rounded-md
              hover:bg-blue-700 active:bg-blue-800
              focus:outline-none focus:ring-2 focus:ring-blue-400
            "
          >
            Log In
          </button>
        </div>
        {/* Error Message */}
        {error && (
          <p className="mt-4 text-center text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        {/* Footer Links */}
        <div className="mt-6 flex justify-between text-sm">
          <button
            onClick={() => navigate("/register")}
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Create account
          </button>
          <button
            onClick={() => navigate("/forgotPassword")}
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Forgot password?
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
