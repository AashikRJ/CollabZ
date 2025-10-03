import React from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
 
export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
 
  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }
 
  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      {/* <aside className="w-64 bg-white border-r p-4">
        <h2 className="text-lg font-semibold mb-4">Navigation</h2>
        <nav className="space-y-2">
          <NavLink
            to="feed"
            className={({ isActive }) =>
              `block px-3 py-2 rounded ${
                isActive ? "bg-blue-600 text-white" : "hover:bg-slate-100"
              }`
            }
          >
            Feed
          </NavLink>
          <NavLink
            to="archived"
            className={({ isActive }) =>
              `block px-3 py-2 rounded ${
                isActive ? "bg-blue-600 text-white" : "hover:bg-slate-100"
              }`
            }
          >
            Archived
          </NavLink>
        </nav>
      </aside> */}
 
      {/* Main */}
      <div className="flex-1 flex flex-col">
        <header className="flex items-center justify-between bg-white border-b px-6 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">
              Signed in as <strong>{user.displayName}</strong>
            </span>
            {/* <img
              src={user.profilePictureUrl || "/avatar.png"}
              alt="avatar"
              className="h-9 w-9 rounded-full border"
            /> */}
          </div>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded bg-slate-900 text-white text-sm"
          >
            Logout
          </button>
        </header>
 
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <Outlet /> {/* FeedPage or ArchivedPage renders here */}
        </main>
      </div>
    </div>
  );
}