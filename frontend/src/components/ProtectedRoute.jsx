import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute() {
  const { userId, loaded } = useContext(AuthContext);

  if (!loaded) return <p>Loading…</p>;  // still checking cookie
  if (!userId) return <Navigate to="/login" replace />;

  return <Outlet />; // renders child routes
}