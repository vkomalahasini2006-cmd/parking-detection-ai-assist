export const API = (import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000").replace(/\/$/, "");

const KEY = "parkvision.session";
export const session = {
  get() {
    try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
  },
  set(value) {
    try { value ? sessionStorage.setItem(KEY, JSON.stringify(value)) : sessionStorage.removeItem(KEY); } catch { /* ignore */ }
    this.current = value;
  },
  current: null,
};
session.current = session.get();
export const token = () => session.current?.token ?? "";

/** URL for <img> and download links, which cannot send an Authorization header. */
export const assetUrl = (path) => `${API}${path}${path.includes("?") ? "&" : "?"}token=${encodeURIComponent(token())}`;

export async function api(path, { method = "GET", json, body } = {}) {
  const headers = token() ? { Authorization: `Bearer ${token()}` } : {};
  if (json !== undefined) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(`${API}${path}`, { method, headers, body: json !== undefined ? JSON.stringify(json) : body });
  } catch {
    throw new Error("Can't reach the backend. Check that it is running.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token() && !path.startsWith("/api/auth")) {
      session.set(null);
      window.location.assign("/login");
    }
    const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(", ") : data.detail;
    throw new Error(detail || "The request failed.");
  }
  return data;
}
