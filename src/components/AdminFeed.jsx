// src/components/AdminFeed.jsx
import React from "react";

export default function AdminFeed({ allPosts = [], loading = false, err = "", deletePost }) {
  if (loading) return <div className="text-slate-600">Loading…</div>;
  if (err) return <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">{err}</div>;

  return (
    <div className="space-y-4">
      {Array.isArray(allPosts) && allPosts.length === 0 ? (
        <div className="text-slate-600">No posts.</div>
      ) : (
        allPosts.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border p-4">
            <div className="flex items-center gap-3 mb-2">
              <img
                src={p.author?.avatarUrl || "/avatar.png"}
                alt={p.author?.name || "Author"}
                className="w-9 h-9 rounded-full object-cover"
                onError={(e) => (e.currentTarget.src = "/avatar.png")}
              />
              <div>
                <div className="font-semibold text-slate-800">{p.title?.trim() || "Untitled Post"}</div>
                <div className="text-xs text-slate-500">
                  by {p.authorName?.trim() || "Unknown Author"} •{" "}
                  {p.createdAt && !isNaN(new Date(p.createdAt))
                    ? new Date(p.createdAt).toLocaleString()
                    : "Unknown Date"}
                </div>
              </div>
              <span className="ml-auto text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {p.status}
              </span>
            </div>

            <p className="text-sm text-slate-700 whitespace-pre-wrap">
              {p.content?.trim() || "No content available."}
            </p>

            {Array.isArray(p.media) && p.media.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {p.media.map((m, i) => (
                  <img key={i} src={m.url} alt={m.caption || "media"} className="w-full rounded-lg object-cover" />
                ))}
              </div>
            )}

            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => deletePost(p.id)}
                className="text-sm px-3 py-1.5 rounded bg-rose-600 text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}