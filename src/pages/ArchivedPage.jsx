// src/pages/ArchivedPage.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import { toImg, onImgError } from "../lib/img";

import API_BASE from "../lib/api";

export default function ArchivedPage() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // modal + toast
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState("");

  const load = async () => {
    if (!token) return navigate("/login");
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/Posts/archived`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Archived error ${res.status}`);
      const data = await res.json();
      setItems(data || []);
    } catch {
      setErr("Failed to load archived posts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unarchivePost = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/Posts/${selectedId}/unarchive`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await load();
      setToast("Post unarchived");
    } catch {
      setToast("Failed to unarchive");
    } finally {
      setShowConfirm(false);
      setSelectedId(null);
    }
  };

  // detect video
  const isVideoItem = (m) => {
    const t = (m?.type || "").toString().toLowerCase();
    if (t === "video") return true;
    if (t === "image") return false;
    const ct = (m?.contentType || "").toLowerCase();
    if (ct.startsWith("video/")) return true;
    const u = (m?.url || "").toLowerCase();
    return u.endsWith(".mp4") || u.endsWith(".webm") || u.endsWith(".mov");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Fixed Navbar */}
      <Navbar />

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 pt-20 pb-6">
        {/* Header bar */}
        <div className="bg-white border rounded-xl p-4 mb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-semibold text-slate-800 text-lg">Archived</div>

            <div className="flex items-center gap-3">
              {/* solid circle avatar, always */}
              <div className="w-10 h-10 shrink-0 rounded-full overflow-hidden ring-1 ring-slate-200">
                <img
                  src={toImg(user?.profilePictureUrl)}
                  alt={user?.displayName || "User"}
                  className="w-full h-full object-cover"
                  onError={onImgError}
                />
              </div>

              <span className="text-sm text-slate-600">
                Signed in as <b className="text-slate-800">{user?.displayName || "User"}</b>
              </span>

              <Link
                to="/feed"
                className="text-sm px-3 py-1 rounded bg-slate-100 hover:bg-slate-200"
              >
                Feed
              </Link>
            </div>
          </div>
        </div>

        {err && (
          <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
            {err}
          </div>
        )}

        {loading ? (
          <div className="text-slate-600">Loading…</div>
        ) : items.length === 0 ? (
          <div className="text-slate-600">No archived posts.</div>
        ) : (
          <ul className="space-y-4">
            {items.map((p) => (
              <li key={p.id} className="bg-white rounded-xl border p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 shrink-0 rounded-full overflow-hidden ring-1 ring-slate-200">
                    <img
                      src={toImg(p.authorAvatarUrl)}
                      alt={p.authorName}
                      className="w-full h-full object-cover"
                      onError={onImgError}
                    />
                  </div>
                  <div>
                    <div className="font-medium text-slate-800">{p.title}</div>
                    <div className="text-xs text-slate-500">
                      by {p.authorName} • {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                  {p.content}
                </p>

                {/* Media */}
                {p.media && p.media.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                    {p.media.map((m, idx) => {
                      const video = isVideoItem(m);
                      const src = toImg(m.url);
                      return (
                        <div key={idx} className="border rounded-lg overflow-hidden">
                          {video ? (
                            <video
                              controls
                              className="w-full h-auto block"
                              preload="metadata"
                            >
                              <source src={src} type={m?.contentType || "video/mp4"} />
                              Your browser does not support the video tag.
                            </video>
                          ) : (
                            <img
                              src={src}
                              alt={m.caption || "attachment"}
                              className="w-full h-full object-cover"
                              onError={onImgError}
                              loading="lazy"
                            />
                          )}
                          {m.caption && (
                            <div className="px-2 py-1 text-xs text-slate-600 bg-white">
                              {m.caption}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Only owner can unarchive */}
                {p.authorId === user.userId && (
                  <div className="mt-4">
                    <button
                      onClick={() => {
                        setSelectedId(p.id);
                        setShowConfirm(true);
                      }}
                      className="text-sm px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200"
                    >
                      Unarchive
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        open={showConfirm}
        title="Unarchive Post"
        message="Do you want to move this post back to your feed?"
        onConfirm={unarchivePost}
        onCancel={() => setShowConfirm(false)}
      />

      {/* Center toast */}
      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}