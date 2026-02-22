// src/components/AdminFeed.jsx
import React from "react";
import { toImg as libToImg, onImgError as libOnImgError } from "../lib/img";

/**
 * Props:
 * - allPosts: Array of posts
 * - loading: boolean
 * - err: string
 * - deletePost: (postId) => void
 * - toImg, onImgError (optional overrides; otherwise we use library helpers)
 */
export default function AdminFeed({
  allPosts = [],
  loading = false,
  err = "",
  deletePost,
  toImg,
  onImgError,
}) {
  const _toImg = toImg || libToImg;
  const _onImgError = onImgError || libOnImgError;

  if (loading) return <div className="text-slate-600">Loading…</div>;
  if (err)
    return (
      <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
        {err}
      </div>
    );
  if (!Array.isArray(allPosts) || allPosts.length === 0) {
    return <div className="text-slate-600">No posts.</div>;
  }

  // Helper: detect if media is video
  const isVideoMedia = (m) => {
    const ct = (m?.contentType || m?.type || "").toLowerCase();
    const byType = ct.startsWith("video/");
    const byExt = /\.(mp4|webm|mov|m4v|ogg)$/i.test((m?.url || "").toLowerCase());
    return byType || byExt;
  };

  return (
    <div className="space-y-4">
      {allPosts.map((p) => {
        const avatarSrc = _toImg(p.authorAvatarUrl || p.author?.avatarUrl || p.author?.profilePictureUrl || "/avatar.png");

        return (
          <div key={p.id} className="bg-white rounded-2xl border p-4">
            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
              <img
                src={avatarSrc}
                alt={p.authorName || p.author?.name || "Author"}
                className="w-9 h-9 rounded-full object-cover"
                onError={_onImgError}
              />
              <div className="min-w-0">
                <div className="font-semibold text-slate-800 truncate">
                  {p.title?.trim() || "Untitled Post"}
                </div>
                <div className="text-xs text-slate-500">
                  by {p.authorName?.trim() || p.author?.name || "Unknown Author"} •{" "}
                  {p.createdAt && !isNaN(new Date(p.createdAt))
                    ? new Date(p.createdAt).toLocaleString()
                    : "Unknown Date"}
                </div>
              </div>
              <span className="ml-auto text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {p.status || "—"}
              </span>
            </div>

            {/* Body */}
            <p className="text-sm text-slate-700 whitespace-pre-wrap">
              {p.content?.trim() || "No content available."}
            </p>

            {/* Media (images + videos) */}
            {Array.isArray(p.media) && p.media.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                {p.media.map((m, i) => {
                  const video = isVideoMedia(m);
                  const imgSrc = _toImg(m.url); // safe for images; videos work as plain URL too

                  return (
                    <div
                      key={i}
                      className="rounded-lg overflow-hidden border bg-black/5"
                    >
                      {video ? (
                        <video
                          controls
                          preload="metadata"
                          className="w-full h-auto block"
                        >
                          <source
                            src={m.url}
                            type={m?.contentType || "video/mp4"}
                          />
                          Your browser does not support the video tag.
                        </video>
                      ) : (
                        <img
                          src={imgSrc}
                          alt={m.caption || "media"}
                          className="w-full h-full object-cover"
                          onError={_onImgError}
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

            {/* Footer actions */}
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => deletePost?.(p.id)}
                className="text-sm px-3 py-1.5 rounded bg-rose-600 text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}