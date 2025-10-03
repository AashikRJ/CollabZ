// src/lib/img.js
const API_BASE = "http://localhost:5269";

export function toImg(url) {
  if (!url) return "/avatar.png";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  // backend returns "/uploads/.."
  return `${API_BASE}${url}`;
}

export function onImgError(e) {
  // prevent infinite error loop
  e.currentTarget.onerror = null;
  e.currentTarget.src = "/avatar.png";
}