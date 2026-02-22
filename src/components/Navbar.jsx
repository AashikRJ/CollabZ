// src/components/Navbar.jsx
import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toImg, onImgError } from "../lib/img";

export default function Navbar({ onAddPost }) {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const location = useLocation();
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const isActive = (path) =>
    location.pathname === path
      ? "text-black bg-white"
      : "text-white/80 hover:text-white hover:bg-white/10";

  const isManager =
    user?.role === "Manager" ||
    (Array.isArray(user?.roles) && user.roles.includes("Manager")) ||
    user?.isManager === true;

  return (
    <>
      {/* Top Navbar */}
      <header className="fixed top-0 inset-x-0 z-40 bg-black text-white shadow">
        <div className="max-w-6xl mx-auto px-3 sm:px-4">
          <div className="h-14 flex items-center gap-3">
            {/* Brand */}
            <button
              className="text-lg sm:text-xl font-bold tracking-wide"
              onClick={() => navigate("/feed")}
              title="CollabZ"
            >
              CollabZ
            </button>

            {/* Menus (always visible, scroll on small screens) */}
            <nav
              className="
                flex-1 flex items-center
                overflow-x-auto whitespace-nowrap
                [-webkit-overflow-scrolling:touch]
              "
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <Link to="/feed" className={`px-2 sm:px-3 py-1.5 rounded-md text-sm ${isActive("/feed")}`}>
                  <b>Feed</b>
                </Link>
                <Link to="/archived" className={`px-2 sm:px-3 py-1.5 rounded-md text-sm ${isActive("/archived")}`}>
                  <b>Archived</b>
                </Link>
                <Link to="/profile" className={`px-2 sm:px-3 py-1.5 rounded-md text-sm ${isActive("/profile")}`}>
                  <b>Profile</b>
                </Link>
                {/* Manager-only link example */}
                {/* {isManager && (
                  <Link
                    to="/manager/reports"
                    className={px-2 sm:px-3 py-1.5 rounded-md text-sm ${isActive("/manager/reports")}}
                  >
                    <b>Reports</b>
                  </Link>
                )} */}
              </div>
            </nav>

            {/* Right side: user + logout */}
            <div className="flex items-center gap-2 sm:gap-3">
              <img
                src={toImg(user?.profilePictureUrl) || "/avatar.png"}
                alt={user?.displayName || "user"}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-white"
                onError={onImgError}
              />
              <div className="hidden sm:block text-xs leading-tight">
                <div className="opacity-80">Signed in as</div>
                <div className="font-semibold -mt-0.5">{user?.displayName || "User"}</div>
              </div>
              <button
                onClick={logout}
                className="ml-1 px-3 py-1 rounded-md text-sm bg-red-500 hover:bg-red-600"
                title="Logout"
              >
                <span className="font-black text-lg">[</span>➜
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Floating round FAB */}
      
      {onAddPost && (
        <button
          onClick={onAddPost}
          className="
            fixed z-50
            bottom-10 right-6
            w-14 h-14 rounded-full
            bg-blue-600 hover:bg-blue-700
            text-white
            shadow-lg flex items-center justify-center
          "
          title="Add Post"
        >
          <span className="text-3xl relative -top-0.5">+</span>
        </button>
      )}
    </>
  );
}