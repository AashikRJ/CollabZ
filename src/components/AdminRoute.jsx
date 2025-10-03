// src/components/AdminRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import AdminPage from "../pages/AdminPage";

export default function AdminRoute() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = Array.isArray(user?.roles) && user.roles.includes("Admin");

  return isAdmin ? <AdminPage /> : <Navigate to="/feed" replace />;
}