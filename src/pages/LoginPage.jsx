// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_BASE;


export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/Auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!res.ok) {
        let msg = "Login failed.";
        try {
          const data = await res.json();
          if (data.title) msg = data.title;
          if (data.detail) msg = data.detail;
        } catch {}
        setError(msg);
        return;
      }

      const data = await res.json(); // { accessToken, displayName, email, roles, userId, profilePictureUrl }
        localStorage.setItem("token", data.accessToken);
        localStorage.setItem("user", JSON.stringify(data));

        // Decide destination based on roles
        const roles = Array.isArray(data.roles) ? data.roles : (data.roles ? [data.roles] : []);
        const dest = roles.includes("Admin") ? "/admin" : "/feed";

        navigate(dest, {
          state: { justLoggedIn: true, displayName: data.displayName },
          replace: true, // prevents going back to login with browser Back
      });
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white shadow rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-black text-center mb-6">
          Sign in to CollabZ
        </h1>

        {error && (
          <div className="mb-4 rounded bg-rose-50 text-rose-700 px-4 py-2 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="you@example.com"
              required
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-black text-white font-bold py-2 rounded-lg border-2 border-transparent hover:bg-white hover:text-black hover:border-black transition-all duration-300 ease-in-out disabled:opacity-60"

          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
          <a href="/forgot-password" className="text-blue-700 hover:underline">
            Forgot your password?
          </a>
          <span>
            Don’t have an account?{" "}
            <a href="/register" className="text-blue-700 hover:underline">
              Register
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}




