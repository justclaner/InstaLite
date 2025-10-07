import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";

import ProtectedRoute from "./components/ProtectedRoute.jsx";

// import components
import Post from "./components/posts/Post.jsx";
import ImageUpload from "./components/ImageUpload.jsx";
import ChatBox from "./components/chat/ChatBox.jsx";
import MakePost from "./components/posts/MakePost.jsx";

// import pages
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import FriendsPage from "./pages/FriendsPage.jsx";
import ChatBotPage from "./pages/ChatBotPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import AddFriendPage from "./pages/AddFriendPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import PostPage from "./pages/PostPage.jsx";

function App() {
  return (
    <Routes>

      {/* does not require authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgotPassword" element={<ForgotPasswordPage />} />
      <Route path="/resetPassword" element={<ResetPasswordPage />} />
      <Route path="/posts/:postId" element={<PostPage />} />

      {/* component testing routes */}
      
      <Route path="/image" element={<ImageUpload />} />
      <Route path="/chatBox" element={<ChatBox />} />
      <Route path="/makePostTest" element={<MakePost />} />

      {/* requires authentication */}
      <Route element={<ProtectedRoute />}>
        <Route path="/home" element={<HomePage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/addFriend" element={<AddFriendPage />} />
        <Route path="/chatBot" element={<ChatBotPage />} />
        <Route path="/chat" element={<ChatPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
