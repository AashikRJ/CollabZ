// src/auth/useAuth.js
export function isAuthenticated() {
  return !!localStorage.getItem("token");
}
export function getUser() {
  const raw = localStorage.getItem("user");
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}