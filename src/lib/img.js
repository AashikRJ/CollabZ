// src/lib/img.js
import API_BASE from "./api";


export const DEFAULT_AVATAR = "/avatar.png";

export function toImg(url) {
  // Handle null/undefined/empty/whitespace
  if (url == null) return "";
  const s = String(url).trim();
  if (!s) return "";

  // Absolute URLs
  if (s.startsWith("http://") || s.startsWith("https://")) return s;

  // Data URLs
  if (s.startsWith("data:")) return s;

  // If backend returns "/uploads/.."
  const path = s.startsWith("/") ? s : `/${s}`;

  return `${API_BASE}${path}`;
}

export function onImgError(e) {
  const img = e.currentTarget;
  img.onerror = null;         // stop loop
  img.src = DEFAULT_AVATAR;   // fallback
}