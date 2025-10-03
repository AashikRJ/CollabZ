// src/App.jsx
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import FeedPage from "./pages/FeedPage";
import ArchivedPage from "./pages/ArchivedPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ProfilePage from "./pages/ProfilePage";
import AdminPage from "./pages/AdminPage";
import ManagerReportsPage from "./pages/ManagerReportsPage";

/* ---------------- Auth helpers ---------------- */

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

function isAuthed() {
  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");
  return Boolean(token && user);
}

function isAdmin() {
  const u = getUser();
  const roles = Array.isArray(u?.roles) ? u.roles : [];
  return roles.includes("Admin");
}

/* -------------- Route guards / helpers -------------- */

// Blocks unauthenticated users from protected routes
function ProtectedRoute({ children }) {
  const location = useLocation();
  if (!isAuthed()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}

// Blocks authenticated users from guest routes (login/register/reset)
function GuestRoute({ children }) {
  if (isAuthed()) {
    // If already logged in, send admins to /admin, others to /feed
    return <Navigate to={isAdmin() ? "/admin" : "/feed"} replace />;
  }
  return children;
}

// Blocks non-admins from admin-only routes
function AdminRoute({ children }) {
  if (!isAuthed()) return <Navigate to="/login" replace />;
  if (!isAdmin()) return <Navigate to="/feed" replace />;
  return children;
}

// Landing under "/" decides where to go based on role
function RoleIndex() {
  return <Navigate to={isAdmin() ? "/admin" : "/feed"} replace />;
}

/* -------------------- App -------------------- */

export default function App() {
  return (

    <BrowserRouter>
      <Routes>
        {/* Guest-only routes */}
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestRoute>
              <ForgotPasswordPage />
            </GuestRoute>
          }
        />
        <Route
          path="/reset-password"
          element={
            <GuestRoute>
              <ResetPasswordPage />
            </GuestRoute>
          }
        />

        <Route
          path="/feed"
          element={
            <FeedPage/>
          }
        />

        

        {/* Protected app layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          {/* Default landing: admin -> /admin, others -> /feed */}
          <Route index element={<RoleIndex />} />

          {/* User/Manager pages */}
          <Route path="feed" element={<FeedPage />} />
          <Route path="archived" element={<ArchivedPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="/manager/reports" element={<ManagerReportsPage />} />
          <Route path="/admin" element={<AdminPage />} />

          {/* Admin-only page */}
          <Route
            path="admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />
        </Route>

        {/* Fallback */}
        <Route
          path="*"
          element={
            <Navigate to={isAuthed() ? (isAdmin() ? "/admin" : "/feed") : "/login"} replace />
          }
        />

      </Routes>
    </BrowserRouter>

  );
}