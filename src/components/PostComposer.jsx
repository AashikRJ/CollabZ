// src/components/PostComposer.jsx
import React, { useEffect, useMemo, useState, useMemo as useMemo2 } from "react";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function PostComposer({ onCreated, onCancel }) {
  const token = localStorage.getItem("token");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState("Public"); // Public | Private | Department
  const [departmentId, setDepartmentId] = useState("");
  const [departments, setDepartments] = useState([]);

  // Selected local files (not yet uploaded)
  const [mediaFiles, setMediaFiles] = useState([]); // File[]
  // Remote media after upload (used in payload)
  const [media, setMedia] = useState([]); // [{url, caption, type, contentType}]
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // --- helpers ---
  const isVideoFile = (file) => {
    const ct = (file?.type || "").toLowerCase();
    if (ct.startsWith("video/")) return true;
    const name = (file?.name || "").toLowerCase();
    return name.endsWith(".mp4") || name.endsWith(".webm") || name.endsWith(".mov");
  };

  // Local preview URLs (object URLs) – cleaned up on change
  const previews = useMemo(() => {
    const arr = mediaFiles.map((f) => ({
      key: `${f.name}-${f.size}-${f.lastModified}`,
      url: URL.createObjectURL(f),
      isVideo: isVideoFile(f),
    }));
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaFiles]);

  useEffect(() => {
    // cleanup object URLs when files change/unmount
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  // load departments once
  useEffect(() => {
    const loadDepts = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/departments`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          setDepartments(Array.isArray(data) ? data : []);
        }
      } catch {
        // ignore silently
      }
    };
    loadDepts();
  }, [token]);

  const needsDept = visibility === "Department";
  const canSubmit = useMemo(() => {
    if (!title.trim() || !content.trim()) return false;
    if (needsDept && !departmentId) return false;
    return true;
  }, [title, content, needsDept, departmentId]);

  async function uploadFiles() {
    if (mediaFiles.length === 0) return [];
    const uploaded = [];

    for (const file of mediaFiles) {
      const form = new FormData();
      form.append("file", file); // must be named "file"

      const res = await fetch(`${API_BASE}/api/Uploads/files`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });

      if (!res.ok) {
        let msg = `Upload failed (${res.status})`;
        try {
          msg += " " + (await res.text());
        } catch {}
        throw new Error(msg);
      }

      // Server returns: { url, contentType, size, type }
      const data = await res.json();
      uploaded.push({
        url: data.url,
        caption: "", // you can let users edit per-item caption later if you want
        type: data.type || ((data.contentType || "").startsWith("video/") ? "video" : "image"),
        contentType: data.contentType || "application/octet-stream",
      });
    }

    return uploaded;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || sending) return;

    setError("");
    setSending(true);
    try {
      const uploaded = await uploadFiles();
      // any pre-existing media (manually added) + newly uploaded
      const payload = {
        title: title.trim(),
        content: content.trim(),
        visibility,
        departmentId: needsDept ? departmentId : null,
        media: [...media, ...uploaded], // [{url, caption, type, contentType}]
      };

      const res = await fetch(`${API_BASE}/api/Posts`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let msg = "Failed to create post.";
        try {
          const errJson = await res.json();
          if (errJson?.title) msg = errJson.title;
          if (errJson?.detail) msg = errJson.detail;
        } catch {}
        throw new Error(msg);
      }

      const created = await res.json();
      onCreated?.(created);

      // reset form
      setTitle("");
      setContent("");
      setVisibility("Public");
      setDepartmentId("");
      setMediaFiles([]);
      setMedia([]);
    } catch (err) {
      setError(err.message || "Failed to create post.");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div className="rounded bg-rose-50 text-rose-700 px-3 py-2 text-sm">
          {error}
        </div>
      )}

      <div className="grid gap-3">
        <input
          className="w-full border rounded-lg px-3 py-2"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
        />
        <textarea
          className="w-full border rounded-lg px-3 py-2 min-h-[120px]"
          placeholder="What's happening?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>

      {/* Visibility + Department */}
      <div className="flex flex-col sm:flex-row gap-3">
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
          className="border rounded-lg px-3 py-2 w-full sm:w-48"
        >
          <option value="Public">Public</option>
          {/* <option value="Private">Private</option> */}
          <option value="Department">Department</option>
        </select>

        {visibility === "Department" && (
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="border rounded-lg px-3 py-2 w-full sm:w-72"
          >
            <option value="">Select department…</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Media upload */}
      <div className="grid gap-2">
        <input
          type="file"
          accept="image/,video/"
          multiple
          onChange={(e) => setMediaFiles(Array.from(e.target.files || []))}
          className="block w-full text-sm"
        />

        {/* Local previews (images & videos) */}
        {previews.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {previews.map((p) => (
              <div key={p.key} className="rounded-lg overflow-hidden border bg-black/5">
                {p.isVideo ? (
                  <video className="w-full h-auto block" controls preload="metadata">
                    <source src={p.url} />
                  </video>
                ) : (
                  <img src={p.url} alt="preview" className="w-full h-44 object-cover" />
                )}
              </div>
            ))}
          </div>
        )}

        {mediaFiles.length > 0 && (
          <div className="text-xs text-slate-600">
            {mediaFiles.length} file(s) selected
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!canSubmit || sending}
          className="bg-black text-white px-4 py-2 rounded-lg disabled:opacity-60"
        >
          {sending ? "Posting…" : "Post"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}