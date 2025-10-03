import { Navigate } from "react-router-dom";

export default function PublicRoute({ children }) {
  const token = localStorage.getItem("token");
  if (token) {
    // already logged in → don’t allow login/register
    return <Navigate to="/feed" replace />;
  }
  return children;
}