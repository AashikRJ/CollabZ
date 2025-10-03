// src/lib/img.js
import API_BASE from "../lib/api";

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