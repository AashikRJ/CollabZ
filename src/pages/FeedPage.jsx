import React, { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";
import PostComposer from "../components/PostComposer";
import { toImg, onImgError } from "../lib/img";
import CommentThread from "../components/CommentThread";
import { Link } from "react-router-dom";
import {
  ChatBubbleLeftRightIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { ChatBubbleOvalLeftIcon } from "@heroicons/react/24/outline";

import API_BASE from "../lib/api";

export default function FeedPage() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = Array.isArray(user?.roles) && user.roles.includes("Admin");

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // composer + modals + toast
  const [showComposer, setShowComposer] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState("");
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // 3-dot menu state: track which post's menu is open
  const [menuOpenFor, setMenuOpenFor] = useState(null);

  // Department-only client filter
  const [deptOnly, setDeptOnly] = useState(false);

  // Base order map
  const [baseOrder, setBaseOrder] = useState({});

  const page = 1;
  const pageSize = 20;

  // --- Manager flag ---
  const isManager =
    user?.role === "Manager" ||
    (Array.isArray(user?.roles) && user.roles.includes("Manager")) ||
    user?.isManager === true;

  // Dept lookup + list for dropdown
  const [deptMap, setDeptMap] = useState({});
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/departments`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return;

        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setDepartments(list);

        const map = {};
        list.forEach((d) => {
          if (d?.id != null) map[String(d.id)] = d.name || "";
        });
        setDeptMap(map);
      } catch {
        /* ignore */
      }
    };
    loadDepts();
  }, [token]);

  const nameForPost = (p) => {
    const inline =
      p?.department?.name || p?.deptName || p?.departmentName || "";
    if (inline) return inline;
    const depId =
      p?.departmentId ??
      p?.deptId ??
      p?.departmentID ??
      p?.department?.id ??
      null;
    if (depId == null) return "";
    return deptMap[String(depId)] || "";
  };

  const load = async () => {
    if (!token) return (window.location.href = "/login");
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(
        `${API_BASE}/api/Posts?page=${page}&pageSize=${pageSize}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error(`feed ${res.status}`);
      const data = await res.json();

      setItems(data.items || []);
      const orderMap = Object.fromEntries(
        (data.items || []).map((p, idx) => [p.id, idx])
      );
      setBaseOrder(orderMap);

      setTotal(data.total || 0);
    } catch (e) {
      setErr("Failed to load feed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleItems = useMemo(() => {
    const filtered = !deptOnly
      ? items
      : items.filter(
          (p) => (p.visibility || "").trim().toLowerCase() === "department"
        );

    const MAX = Number.MAX_SAFE_INTEGER;
    return [...filtered].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      const ia = baseOrder[a.id] ?? MAX;
      const ib = baseOrder[b.id] ?? MAX;
      return ia - ib;
    });
  }, [items, deptOnly, baseOrder]);

  // --- Manager actions: Pin / Unpin ---
  const pinPost = async (postId) => {
    setItems((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isPinned: true } : p))
    );
    try {
      const res = await fetch(`${API_BASE}/api/Manager/posts/${postId}/pin`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setToast("Post pinned");
    } catch {
      setItems((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isPinned: false } : p))
      );
      setToast("Failed to pin post");
    }
  };

  const unpinPost = async (postId) => {
    setItems((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isPinned: false } : p))
    );
    try {
      const res = await fetch(`${API_BASE}/api/Manager/posts/${postId}/unpin`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setToast("Post unpinned");
    } catch {
      setItems((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isPinned: true } : p))
      );
      setToast("Failed to unpin post");
    }
  };

  const archivePost = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/Posts/${selectedId}/archive`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await load();
      setToast("Post archived");
    } catch {
      setToast("Failed to archive");
    } finally {
      setShowConfirm(false);
      setSelectedId(null);
    }
  };

  const deletePost = async () => {
    if (!selectedId) return;
    try {
      const res = await fetch(`${API_BASE}/api/Posts/${selectedId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((x) => x.id !== selectedId));
      setToast("Post deleted");
    } catch {
      setToast("Failed to delete post");
    } finally {
      setShowDeleteConfirm(false);
      setSelectedId(null);
    }
  };

  const handleCreated = async () => {
    setShowComposer(false);
    await load();
    setToast("Post sent for approval");
  };

  // --- EDIT POST (frontend) ---
  const [showEdit, setShowEdit] = useState(false);
  const [editPost, setEditPost] = useState(null);

  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editVisibility, setEditVisibility] = useState("Public");
  const [editDepartmentId, setEditDepartmentId] = useState(null);

  const [savingEdit, setSavingEdit] = useState(false);

  const openEdit = (p) => {
    setEditPost(p);
    setEditTitle(p.title || "");
    setEditContent(p.content || "");
    setEditVisibility(p.visibility || "Public");
    setEditDepartmentId(p.departmentId ?? null);
    setShowEdit(true);
  };

  const closeEdit = () => {
    setShowEdit(false);
    setEditPost(null);
    setEditTitle("");
    setEditContent("");
    setEditVisibility("Public");
    setEditDepartmentId(null);
  };

  const saveEdit = async () => {
    if (!editPost) return;

    if (editVisibility === "Department" && !editDepartmentId) {
      setToast("Select a department");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`${API_BASE}/api/Posts/${editPost.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          visibility: editVisibility,
          departmentId:
            editVisibility === "Department" ? editDepartmentId : null,
          isArchived: editPost.isArchived ?? false,
          media: editPost.media ?? [],
        }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `Edit failed: ${res.status}`);
      }

      const updated = await res.json();
      setItems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

      setToast("Post updated");
      closeEdit();
    } catch (e) {
      console.error(e);
      setToast("Failed to update post");
    } finally {
      setSavingEdit(false);
    }
  };

  // --- helper: robust check for video (supports old rows without type) ---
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
      <Navbar onAddPost={() => setShowComposer(true)} />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="h-14" />
        {isAdmin && (
          <div className="mb-4">
            <Link
              to="/admin"
              className="text-sm font-medium text-black hover:underline"
            >
              View Admin Dashboard →
            </Link>
          </div>
        )}

        {/* Filter bar */}
        <div className="mb-4 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            {deptOnly ? "Showing department-only posts" : "Showing all posts"}
            {total ? (
              <span className="ml-2 opacity-70">
                ({visibleItems.length} / {total})
              </span>
            ) : null}
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-blue-500"
              checked={deptOnly}
              onChange={(e) => setDeptOnly(e.target.checked)}
            />
            <span>Department only</span>
          </label>
        </div>

        {err && (
          <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
            {err}
          </div>
        )}

        {loading ? (
          <div className="text-slate-600">Loading…</div>
        ) : visibleItems.length === 0 ? (
          <div className="text-slate-600">
            {deptOnly ? "No department posts yet." : "No posts yet."}
          </div>
        ) : (
          <ul className="space-y-4">
            {visibleItems.map((p) => (
              <li
                key={p.id}
                className="bg-white rounded-xl border p-4 relative"
              >
                {/* Top-right section: Labels + 3-dot menu */}
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  {/* Labels */}
                  <div className="flex flex-col items-end gap-1">
                    {p.isPinned && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        Pinned
                      </span>
                    )}
                    <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      {p.visibility === "Department"
                        ? "Department"
                        : p.visibility}
                    </span>
                    {p.visibility === "Department" && nameForPost(p) && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                        {nameForPost(p)}
                      </span>
                    )}
                  </div>

                  {/* 3-dot menu button */}
                  {(p.authorId === user.userId || isManager) && (
                    <div className="relative">
                      <button
                        type="button"
                        className="p-1 rounded-full hover:bg-slate-100 transition-colors"
                        onClick={() =>
                          setMenuOpenFor((prev) =>
                            prev === p.id ? null : p.id
                          )
                        }
                      >
                        {/* 3-dot icon */}
                        <span className="inline-flex flex-col justify-center items-center gap-[2px]">
                          <span className="w-1 h-1 rounded-full bg-slate-500" />
                          <span className="w-1 h-1 rounded-full bg-slate-500" />
                          <span className="w-1 h-1 rounded-full bg-slate-500" />
                        </span>
                      </button>

                      {/* Dropdown Menu */}
                      {menuOpenFor === p.id && (
                        <div className="absolute right-0 mt-1 w-40 bg-white border border-slate-200 rounded shadow-lg z-20 text-sm">
                          {/* Edit (author only) */}
                          {p.authorId === user.userId && !p.isArchived && (
                            <button
                              type="button"
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 transition-colors border-b border-slate-100"
                              onClick={() => {
                                openEdit(p);
                                setMenuOpenFor(null);
                              }}
                            >
                              Edit
                            </button>
                          )}

                          {/* Archive (author only, and not archived) */}
                          {p.authorId === user.userId && !p.isArchived && (
                            <button
                              type="button"
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 transition-colors border-b border-slate-100"
                              onClick={() => {
                                setSelectedId(p.id);
                                setShowConfirm(true);
                                setMenuOpenFor(null);
                              }}
                            >
                              Archive
                            </button>
                          )}

                          {/* Pin / Unpin (manager only) */}
                          {isManager && (
                            <button
                              type="button"
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 transition-colors"
                              onClick={() => {
                                if (p.isPinned) {
                                  unpinPost(p.id);
                                } else {
                                  pinPost(p.id);
                                }
                                setMenuOpenFor(null);
                              }}
                            >
                              {p.isPinned ? "Unpin" : "Pin"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Header */}
                <div className="flex items-start mb-3">
                  {/* Avatar */}
                  <img
                    src={toImg(p.authorAvatarUrl) || "/avatar.png"}
                    alt={p.authorName}
                    className="w-10 h-10 rounded-full object-cover mr-3"
                    onError={onImgError}
                  />

                  {/* Title + meta */}
                  <div className="flex-1 min-w-0 pr-32">
                    <div className="font-medium text-slate-900 whitespace-normal break-words">
                      {p.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      by {p.authorName} •{" "}
                      {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Body */}
                <p className="text-sm text-slate-800 whitespace-pre-wrap mb-3">
                  {p.content}
                </p>

                {/* Media */}
                {Array.isArray(p.media) && p.media.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                    {p.media.map((m, idx) => {
                      const video = isVideoItem(m);
                      const src = toImg(m.url);
                      return (
                        <div
                          key={idx}
                          className="rounded-lg overflow-hidden border"
                        >
                          {video ? (
                            <video
                              controls
                              className="w-full h-auto block"
                              preload="metadata"
                            >
                              <source
                                src={src}
                                type={m?.contentType || "video/mp4"}
                              />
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
                            <div className="px-3 py-2 text-xs text-slate-600">
                              {m.caption}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Footer actions */}
                <div className="mt-2 flex items-center gap-3">
                  <button
  onClick={() => setShowCommentsFor(p)}
  className="w-6 h-6 flex items-center justify-center rounded
             bg-slate-200 text-slate-800
             hover:bg-slate-500 hover:text-white transition"
  title="Comments"
>
  <ChatBubbleOvalLeftIcon className="w-4 h-4" />
</button>

                  {/* Delete button - footer (author only) */}
                  {p.authorId === user.userId && (
                    <button
  onClick={() => {
    setSelectedId(p.id);
    setShowDeleteConfirm(true);
  }}
  className="w-6 h-6 flex items-center justify-center rounded
             bg-slate-200 text-slate-800
             hover:bg-rose-500 hover:text-white transition"
  title="Delete post"
>
  <TrashIcon className="w-4 h-4" />
</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Composer Modal */}
      {showComposer && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowComposer(false)}
          />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl">
              <div className="flex items-center justify-between px-5 py-3 border-b">
                <h3 className="text-lg font-semibold">Create Post</h3>
                <button
                  onClick={() => setShowComposer(false)}
                  className="text-slate-500 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>
              <div className="p-5">
                <PostComposer
                  onCreated={handleCreated}
                  onCancel={() => setShowComposer(false)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEdit && editPost && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={savingEdit ? undefined : closeEdit}
          />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl">
              <div className="flex items-center justify-between px-5 py-3 border-b">
                <h3 className="text-lg font-semibold">Edit Post</h3>
                <button
                  onClick={savingEdit ? undefined : closeEdit}
                  className="text-slate-500 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Title
                  </label>
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1 w-full border rounded px-3 py-2 text-sm"
                    placeholder="Title"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Content
                  </label>
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="mt-1 w-full border rounded px-3 py-2 text-sm min-h-[140px]"
                    placeholder="Write something..."
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Visibility
                  </label>
                  <select
                    value={editVisibility}
                    onChange={(e) => setEditVisibility(e.target.value)}
                    className="mt-1 w-full border rounded px-3 py-2 text-sm"
                  >
                    <option value="Public">Public</option>
                    <option value="Department">Department</option>
                  </select>
                </div>

                {editVisibility === "Department" && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Department
                    </label>
                    <select
                      value={editDepartmentId || ""}
                      onChange={(e) =>
                        setEditDepartmentId(e.target.value || null)
                      }
                      className="mt-1 w-full border rounded px-3 py-2 text-sm"
                    >
                      <option value="">Select department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>

                    {!editDepartmentId && (
                      <div className="text-xs text-rose-600 mt-1">
                        Please select a department for Department visibility.
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={closeEdit}
                    disabled={savingEdit}
                    className="text-sm px-3 py-1.5 rounded bg-slate-100 text-slate-800 hover:bg-slate-200 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEdit}
                    disabled={savingEdit}
                    className="text-sm px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingEdit ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCommentsFor && (
        <CommentThread
          post={showCommentsFor}
          open={!!showCommentsFor}
          onClose={() => setShowCommentsFor(null)}
        />
      )}

      <ConfirmModal
        open={showConfirm}
        title="Archive Post"
        message="Move this post to Archived? You can unarchive it later."
        onConfirm={archivePost}
        onCancel={() => setShowConfirm(false)}
      />
      <ConfirmModal
        open={showDeleteConfirm}
        title="Delete post?"
        message="This will permanently remove the post and its comments."
        confirmText="Delete"
        confirmTone="danger"
        onConfirm={deletePost}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
