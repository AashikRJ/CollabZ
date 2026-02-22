import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Toast from "../components/Toast";
import { toImg, onImgError } from "../lib/img";

import API_BASE from "../lib/api";

export default function ProfilePage() {
  const token = localStorage.getItem("token");
  const [me, setMe] = useState(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");
  const [err, setErr] = useState("");

  const loadMe = async () => {
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/Users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMe(data);
      // also refresh localStorage user for navbar
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...stored,
          displayName: data.displayName,
          profilePictureUrl: data.profilePictureUrl,
          userId: data.id,
          email: data.email,
          roles: data.roles || stored.roles,
        })
      );
    } catch {
      setErr("Failed to load profile.");
    }
  };

  useEffect(() => {
    loadMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadAvatar = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setErr("");
    try {
      // 1) upload file to /api/uploads (multipart/form-data)
      const fd = new FormData();
      fd.append("file", file);
      const up = await fetch(`${API_BASE}/api/Uploads/images`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!up.ok) throw new Error("upload failed");
      const upJson = await up.json(); // { url: "/uploads/xxx.png", contentType: "image/png", size: ... }
      const imageUrl = upJson.url;

      // 2) save avatar url on the user
      const res = await fetch(`${API_BASE}/api/Users/me/profile-picture`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: imageUrl }),
      });
      if (!res.ok) throw new Error("save failed");

      setToast("Profile picture updated");
      setFile(null);
      await loadMe();
    } catch {
      setErr("Failed to update profile picture.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Fixed Navbar */}
      <Navbar />

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 pt-20 pb-8">
        <div className="bg-white rounded-2xl border p-6">
          <h1 className="text-xl font-semibold text-slate-800 mb-4">My Profile</h1>

          {err && (
            <div className="mb-4 rounded bg-rose-50 text-rose-700 px-3 py-2 text-sm">
              {err}
            </div>
          )}

          {!me ? (
            <div className="text-slate-600">Loading…</div>
          ) : (
            <>
              {/* Top section */}
              <div className="flex items-center gap-4 mb-6">
                <img
                  src={toImg(me.profilePictureUrl) || "/avatar.png"}
                  alt={me.displayName}
                  className="w-20 h-20 rounded-full object-cover border"
                  onError={onImgError}
                />
                <div>
                  <div className="text-lg font-medium">{me.displayName}</div>
                  <div className="text-sm text-slate-600">{me.email}</div>
                  {me.roles?.length > 0 && (
                    <div className="text-xs text-slate-500 mt-1">
                      Roles: {me.roles.join(", ")}
                    </div>
                  )}
                </div>
              </div>

              {/* Upload avatar */}
              <form onSubmit={uploadAvatar}  className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Change profile picture
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-sm file:mr-3 file:py-2 file:px-3 file:rounded file:border-0 file:bg-slate-100 hover:file:bg-slate-200"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    JPG/PNG up to ~2MB recommended.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!file || uploading}
                  className="px-4 py-2 rounded bg-black text-white hover:bg-gray-700 disabled:opacity-0"

                >
                  {uploading ? "Uploading…" : "Save picture"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Center toast */}
      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}