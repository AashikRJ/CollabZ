import React, { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function CommentForm({
  postId,
  parentId = null,
  onPosted,
  autoFocus = false,
}) {
  const token = localStorage.getItem("token");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  const canSubmit = text.trim().length > 0 && !submitting;

  const submit = async (e) => {
    e?.preventDefault?.();
    if (!canSubmit || !token) return;

    setSubmitting(true);
    setErr("");
    try {
      const res = await fetch(`${API_BASE}/api/Comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          postId,
          parentCommentId: parentId, // keep null for top-level
          content: text.trim(),
        }),
      });

      if (!res.ok) {
        let msg = "Failed to post comment.";
        try {
          const data = await res.json();
          if (data.title) msg = data.title;
          if (data.detail) msg = data.detail;
        } catch {}
        setErr(msg);
        return;
      }

      setText("");
      onPosted?.(); // reload list
    } catch {
      setErr("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      {err && (
        <div className="text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
          {err}
        </div>
      )}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200"
        rows={3}
        placeholder="Write a comment…"
        autoFocus={autoFocus}
      />
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!canSubmit}
          className="px-3 py-1.5 rounded bg-black text-white text-sm hover:bg-black disabled:opacity-60"
        >
          {submitting ? "Posting…" : "Post comment"}
        </button>
      </div>
    </form>
  );
}