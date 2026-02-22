import React, { useEffect, useMemo, useState } from "react";
import CommentForm from "./CommentForm";
import { toImg, onImgError } from "../lib/img";

import API_BASE from "../lib/api";

// Build a nested tree from a flat list
function buildTree(items) {
  const byId = new Map();
  items.forEach((c) => byId.set(c.id, { ...c, replies: [] }));
  const roots = [];
  items.forEach((c) => {
    if (c.parentCommentId && byId.has(c.parentCommentId)) {
      byId.get(c.parentCommentId).replies.push(byId.get(c.id));
    } else {
      roots.push(byId.get(c.id));
    }
  });
  return roots;
}

function CommentItem({ node, currentUserId, onDelete, onReply }) {
  const canDelete = node.authorId === currentUserId;

  return (
    <li className="mb-4">
      <div className="bg-white border rounded-lg p-3">
        {/* Header: Avatar + name + time */}
        <div className="flex items-start gap-3 mb-1">
          <img
            src={toImg(node.authorAvatarUrl) || "/avatar.png"}
            onError={onImgError}
            alt={node.authorName}
            className="w-8 h-8 rounded-full object-cover mt-0.5"
          />

          <div className="text-sm text-slate-600">
            <span className="font-medium text-slate-800">
              {node.authorName}
            </span>{" "}
            • {new Date(node.createdAt).toLocaleString()}
          </div>
        </div>

        <div className="text-sm text-slate-800 whitespace-pre-wrap">
          {node.content}
        </div>

        <div className="mt-2 flex gap-3 text-xs">
          <button
            onClick={() => onReply(node.id)}
            className="text-blue-600 hover:underline"
          >
            Reply
          </button>
          {canDelete && (
            <button
              onClick={() => onDelete(node.id)}
              className="text-rose-600 hover:underline"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Replies */}
      {node.replies?.length > 0 && (
        <ul className="mt-2 pl-5 border-l">
          {node.replies.map((r) => (
            <CommentItem
              key={r.id}
              node={r}
              currentUserId={currentUserId}
              onDelete={onDelete}
              onReply={onReply}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function CommentThread({ post, open, onClose }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [flat, setFlat] = useState([]);

  const [replyTo, setReplyTo] = useState(null); // commentId to reply to

  const load = async () => {
    if (!open || !token) return;
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/Comments/by-post/${post.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const data = await res.json(); // List<CommentDto>
      setFlat(Array.isArray(data) ? data : []);
    } catch {
      setErr("Failed to load comments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post?.id]);

  const tree = useMemo(() => buildTree(flat), [flat]);

  const handleDelete = async (commentId) => {
    if (!token) return;
    if (!window.confirm("Delete this comment?")) return;

    try {
      const res = await fetch(`${API_BASE}/api/Comments/${commentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await load();
    } catch {
      alert("Failed to delete.");
    }
  };

  const startReply = (commentId) => setReplyTo(commentId);
  const stopReply = () => setReplyTo(null);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start md:items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="px-5 py-3 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            Comments · <span className="text-slate-600">{post.title}</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-auto">
          {err && (
            <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
              {err}
            </div>
          )}

          {loading ? (
            <div className="text-slate-600">Loading…</div>
          ) : tree.length === 0 ? (
            <div className="text-slate-500 text-sm mb-4">No comments yet.</div>
          ) : (
            <ul>
              {tree.map((n) => (
                <CommentItem
                  key={n.id}
                  node={n}
                  currentUserId={user?.userId}
                  onDelete={handleDelete}
                  onReply={startReply}
                />
              ))}
            </ul>
          )}

          {/* New top-level comment */}
          <div className="mt-4">
            <CommentForm
              postId={post.id}
              onPosted={load}
              autoFocus={tree.length === 0}
            />
          </div>

          {/* Inline reply form */}
          {replyTo && (
            <div className="mt-4 border-t pt-4">
              <div className="text-sm text-slate-600 mb-2">
                Replying to a comment
              </div>
              <CommentForm
                postId={post.id}
                parentId={replyTo}
                onPosted={() => {
                  stopReply();
                  load();
                }}
                autoFocus
              />
              <div className="mt-2">
                <button
                  className="text-xs text-slate-600 hover:underline"
                  onClick={stopReply}
                >
                  Cancel reply
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}