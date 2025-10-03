// src/routes/GuestRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../auth/useAuth";
 
export default function GuestRoute({ children }) {
  return isAuthenticated() ? <Navigate to="/feed" replace /> : children;
}