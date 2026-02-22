
// src/pages/AdminPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import UsersTable from "../components/UsersTable";
import AdminFeed from "../pages/AdminFeed";
import { toImg, onImgError } from "../lib/img";   // helpers

import API_BASE from "../lib/api";

/* ---------- API Helpers ---------- */
async function apiGet(path) {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText} — ${text || "no body"}`);
  }
  return res.json();
}

async function apiSend(path, method = "POST", bodyObj) {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(bodyObj ? { "Content-Type": "application/json" } : {}),
    },
    body: bodyObj ? JSON.stringify(bodyObj) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText} — ${text || "no body"}`);
  }
  return res.status === 204 ? null : res.json();
}

/* ---------- Main Admin Page ---------- */
export default function AdminPage() {
  const me = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const [section, setSection] = useState("users");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Data
  const [users, setUsers] = useState([]);
  const [allPosts, setAllPosts] = useState([]);
  const [pendingPosts, setPendingPosts] = useState([]);

  // Toast
  const [toast, setToast] = useState("");

  // Users paging & filters
  const [userPage, setUserPage] = useState(1);
  const [userPageSize, setUserPageSize] = useState(50);
  const [userSearch, setUserSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userIsActive, setUserIsActive] = useState("");
  const [userTotal, setUserTotal] = useState(0);

  // Bulk actions
  const [bulkApproving, setBulkApproving] = useState(false);
  const [bulkRejecting, setBulkRejecting] = useState(false);

  // Modal state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkActionType, setBulkActionType] = useState(null); // "approve" | "reject"
  const [bulkReason, setBulkReason] = useState("");

  /* ---------------- API calls ---------------- */
  const loadUsers = async () => {
    setLoading(true);
    setErr("");
    try {
      const params = new URLSearchParams();
      params.set("page", String(userPage));
      params.set("pageSize", String(userPageSize));
      if (userSearch.trim()) params.set("search", userSearch.trim());
      if (userRole) params.set("role", userRole);
      if (userIsActive !== "") params.set("isActive", userIsActive);

      const data = await apiGet(`/api/Admin/users?${params.toString()}`);
      const rawUsers = Array.isArray(data) ? data : data.items || [];
      const total = Array.isArray(data) ? rawUsers.length : (data.total ?? rawUsers.length);
      setUserTotal(total);
      const normalized = rawUsers.filter((u) => !(u.roles || []).includes("Admin"));
      setUsers(normalized);
    } catch (e) {
      setErr(`Failed to load users. ${e.message}`);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadAllPosts = async () => {
    setLoading(true);
    setErr("");
    try {
      const data = await apiGet("/api/posts");
      setAllPosts(data.items || []);
    } catch (e) {
      setErr(`Failed to load posts. ${e.message}`);
      setAllPosts([]);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingPosts = async () => {
    setLoading(true);
    setErr("");
    try {
      const response = await apiGet("/api/Admin/posts/pending");
      const posts = Array.isArray(response?.items) ? response.items : [];
      setPendingPosts(posts);
    } catch (error) {
      setErr(`Failed to load pending posts. ${error.message}`);
      setPendingPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    if (section === "users") loadUsers();
    if (section === "feed") loadAllPosts();
    if (section === "pending") loadPendingPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, token, userPage, userPageSize, userSearch, userRole, userIsActive]);

  const changeRole = async (userId, targetRole, reason) => {
    try {
      await apiSend(`/api/Admin/users/${userId}/role`, "POST", {
        role: targetRole,
        reason: reason || "",
      });
      setToast(`Role updated to ${targetRole}`);
      await loadUsers();
    } catch {
      setToast("Failed to update role");
    }
  };

  const deletePost = async (postId) => {
    if (!window.confirm("Delete this post?")) return;
    try {
      await apiSend(`/api/Admin/posts/${postId}`, "DELETE");
      setToast("Post deleted");
      await loadAllPosts();
    } catch {
      setToast("Failed to delete post");
    }
  };

  const approvePost = async (postId) => {
    try {
      await apiSend(`/api/Admin/posts/${postId}/approve`, "POST");
      setToast("Post approved");
      await loadPendingPosts();
    } catch {
      setToast("Failed to approve");
    }
  };

  const rejectPost = async (postId) => {
    const reason = window.prompt("Reason for rejection (optional):") || "";
    try {
      await apiSend(`/api/Admin/posts/${postId}/reject`, "POST", { reason });
      setToast("Post rejected");
      await loadPendingPosts();
    } catch {
      setToast("Failed to reject");
    }
  };

  const approveAllPosts = async () => {
    if (!pendingPosts.length) return;
    setBulkApproving(true);
    try {
      await Promise.all(
        pendingPosts.map((p) => apiSend(`/api/Admin/posts/${p.id}/approve`, "POST"))
      );
      setToast("All posts approved");
      await loadPendingPosts();
    } catch {
      setToast("Failed to approve all posts");
    } finally {
      setBulkApproving(false);
    }
  };

  const rejectAllPosts = async (reason = "") => {
    if (!pendingPosts.length) return;
    setBulkRejecting(true);
    try {
      await Promise.all(
        pendingPosts.map((p) =>
          apiSend(`/api/Admin/posts/${p.id}/reject`, "POST", { reason })
        )
      );
      setToast("All posts rejected");
      await loadPendingPosts();
    } catch {
      setToast("Failed to reject all posts");
    } finally {
      setBulkRejecting(false);
    }
  };

  const isAdmin = useMemo(
    () => Array.isArray(me?.roles) && me.roles.includes("Admin"),
    [me]
  );
  if (!isAdmin) {
    return (
      <div className="p-6">
        <div className="max-w-xl mx-auto bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700">
          You don’t have access to the admin panel.
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white p-4">
        <div className="text-sm uppercase tracking-wide text-slate-400 mb-2">
          Admin Panel
        </div>
        <nav className="space-y-1">
          <button
            className={`block w-full text-left px-3 py-2 rounded ${
              section === "users" ? "bg-slate-700" : "hover:bg-slate-700"
            }`}
            onClick={() => setSection("users")}
          >
            Manage Users
          </button>
          <button
            className={`block w-full text-left px-3 py-2 rounded ${
              section === "feed" ? "bg-slate-700" : "hover:bg-slate-700"
            }`}
            onClick={() => setSection("feed")}
          >
            Moderate Posts
          </button>
          <button
            className={`block w-full text-left px-3 py-2 rounded ${
              section === "pending" ? "bg-slate-700" : "hover:bg-slate-700"
            }`}
            onClick={() => setSection("pending")}
          >
            Pending Posts
          </button>
        </nav>
        <button
          onClick={() => navigate("/feed")}
          className="mt-4 block w-full text-left px-3 py-2 rounded bg-white text-black hover:bg-slate-700 hover:text-white text-sm transition-colors duration-300 ease-in-out"
        >
          <b>CollabZ</b>
        </button>
        <div className="mt-6 text-xs text-slate-400">
          <div>Signed in as</div>
          <div className="text-white">{me?.displayName || "Admin"}</div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 bg-slate-50">
        {section === "users" && (
          <UsersTable
            users={users}
            loading={loading}
            err={err}
            userPage={userPage}
            setUserPage={setUserPage}
            userTotal={userTotal}
            userPageSize={userPageSize}
            setUserPageSize={setUserPageSize}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            setUserSearch={setUserSearch}
            userRole={userRole}
            setUserRole={setUserRole}
            userIsActive={userIsActive}
            setUserIsActive={setUserIsActive}
            loadUsers={loadUsers}
            changeRole={changeRole}
          />
        )}
        {section === "feed" && (
          <AdminFeed
            allPosts={allPosts}
            loading={loading}
            err={err}
            deletePost={deletePost}
            toImg={toImg}
            onImgError={onImgError}
          />
        )}
        {section === "pending" && (
          <PendingList
            pendingPosts={pendingPosts}
            loading={loading}
            err={err}
            approvePost={approvePost}
            rejectPost={rejectPost}
            approveAll={() => {
              setBulkActionType("approve");
              setShowBulkModal(true);
            }}
            rejectAll={() => {
              setBulkActionType("reject");
              setShowBulkModal(true);
            }}
            bulkApproving={bulkApproving}
            bulkRejecting={bulkRejecting}
            toImg={toImg}
            onImgError={onImgError}
          />
        )}
      </main>

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-2 rounded shadow-lg animate-fade-in">
          {toast}
        </div>
      )}

      {/* Confirm modal for bulk actions */}
      <ConfirmModal
        open={showBulkModal}
        title={
          bulkActionType === "approve"
            ? "Approve All Pending Posts"
            : "Reject All Pending Posts"
        }
        message={
          bulkActionType === "approve"
            ? `Are you sure you want to approve all ${pendingPosts.length} pending posts?`
            : `Are you sure you want to reject all ${pendingPosts.length} pending posts?`
        }
        showReason={bulkActionType === "reject"}
        reason={bulkReason}
        setReason={setBulkReason}
        onCancel={() => {
          setShowBulkModal(false);
          setBulkReason("");
        }}
        onConfirm={async () => {
          setShowBulkModal(false);
          if (bulkActionType === "approve") {
            await approveAllPosts();
          } else {
            await rejectAllPosts(bulkReason);
          }
          setBulkReason("");
        }}
      />
    </div>
  );
}

/* ---------- Confirm Modal ---------- */
function ConfirmModal({ open, title, message, showReason, reason, setReason, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
        <h2 className="text-lg font-semibold mb-2">{title}</h2>
        <p className="text-sm text-slate-600 mb-4">{message}</p>
        {showReason && (
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            className="w-full border rounded px-2 py-1 text-sm mb-4"
            rows={3}
          />
        )}
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-sm"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-3 py-1.5 rounded text-sm text-white ${
              showReason
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Pending List (with video rendering) ---------- */
function PendingList({
  pendingPosts = [],
  loading = false,
  err = "",
  approvePost,
  rejectPost,
  approveAll,
  rejectAll,
  bulkApproving = false,
  bulkRejecting = false,
  toImg,
  onImgError,
}) {
  if (loading) return <div className="text-slate-600">Loading…</div>;
  if (err)
    return (
      <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
        {err}
      </div>
    );

  const noPending = !Array.isArray(pendingPosts) || pendingPosts.length === 0;
  const bulkDisabled = noPending || bulkApproving || bulkRejecting;

  // Detect if a media item is a video
  const isVideo = (m) => {
    const t = (m?.type || "").toLowerCase();
    if (t === "video") return true;
    if (t === "image") return false;
    const ct = (m?.contentType || "").toLowerCase();
    if (ct.startsWith("video/")) return true;
    const u = (m?.url || "").toLowerCase();
    return u.endsWith(".mp4") || u.endsWith(".webm") || u.endsWith(".mov");
  };

  return (
    <div className="space-y-4">
      {/* Bulk actions */}
      <div className="flex items-center gap-3 mb-2">
        <button
          onClick={approveAll}
          disabled={bulkDisabled}
          className="px-3 py-1.5 rounded font-bold bg-black text-white hover:bg-white hover:text-black text-sm disabled:opacity-50 transition-colors duration-300 ease-in-out border border-black"
        >
          {bulkApproving ? "Approving…" : "Approve All"}
        </button>
        <button
          onClick={rejectAll}
          disabled={bulkDisabled}
          className="px-3 py-1.5 rounded font-bold bg-black text-white hover:bg-white hover:text-black text-sm disabled:opacity-50 transition-colors duration-300 ease-in-out border border-black"
        >
          {bulkRejecting ? "Rejecting…" : "Reject All"}
        </button>
      </div>

      {/* List */}
      {noPending ? (
        <div className="text-slate-600">No pending posts…</div>
      ) : (
        pendingPosts.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border p-4">
            <div className="flex items-center gap-3 mb-2">
              <img
                src={toImg(p.authorAvatarUrl || p.author?.avatarUrl) || "/avatar.png"}
                alt={p.authorName?.trim() || "Author"}
                className="w-9 h-9 rounded-full object-cover"
                onError={onImgError}
              />
              <div>
                <div className="font-semibold text-slate-800">
                  {p.title?.trim() || "Untitled Post"}
                </div>
                <div className="text-xs text-slate-500">
                  by {p.authorName?.trim() || "Unknown Author"} •{" "}
                  {p.createdAt && !isNaN(new Date(p.createdAt))
                    ? new Date(p.createdAt).toLocaleString()
                    : "Unknown Date"}
                </div>
              </div>
              <span className="ml-auto text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                Pending
              </span>
            </div>

            <p className="text-sm text-slate-700 whitespace-pre-wrap">
              {p.excerpt?.trim() || p.content?.trim() || "No content available."}
            </p>

            {/* Media (image/video) */}
            {Array.isArray(p.media) && p.media.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {p.media.map((m, i) => {
                  const video = isVideo(m);
                  const src = toImg(m.url);
                  return (
                    <div key={i} className="rounded-lg overflow-hidden border bg-black/5">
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
                          alt={m.caption || "media"}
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

            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => approvePost(p.id)}
                className="px-3 py-1.5 rounded font-bold bg-black text-white hover:bg-white hover:text-black text-sm disabled:opacity-50 transition-colors duration-300 ease-in-out border border-black"
              >
                Approve
              </button>
              <button
                onClick={() => rejectPost(p.id)}
                className="px-3 py-1.5 rounded font-bold bg-black text-white hover:bg-white hover:text-black text-sm disabled:opacity-50 transition-colors duration-300 ease-in-out border border-black"
              >
                Reject
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}


