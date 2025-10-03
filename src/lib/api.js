// src/lib/api.js
const API = process.env.REACT_APP_API_BASE; // value is baked in at build time

// --- low-level fetch wrapper (optional but handy)
async function apiFetch(path, init = {}) {
  const res = await fetch(`${API}${path}`, init);
  if (!res.ok) {
    // try to surface useful error text
    let msg = `HTTP ${res.status}`;
    try { msg += ` ${await res.text()}`; } catch {}
    throw new Error(msg);
  }
  // 204 = no content
  if (res.status === 204) return null;
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : res.text();
}

export async function apiGet(path, token) {
  return apiFetch(path, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
}

export async function apiPost(path, body, token) {
  return apiFetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(body)
  });
}

export async function apiDelete(path, token) {
  return apiFetch(path, {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
}

// Multipart/form-data (images/videos)
export async function apiUpload(path, file, token, fieldName = "file") {
  const form = new FormData();
  form.append(fieldName, file);
  return apiFetch(path, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form
  });
}

export { API as API_BASE };         // named export if you want the raw base
export default API;                  // default export for convenience