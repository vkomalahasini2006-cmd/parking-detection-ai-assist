import { api } from "./api";

export async function loginUser({ email, password }) {
  const data = await api("/api/auth/login", { method: "POST", json: { email, password } });
  return { user: data.user, token: data.access_token, demo: false };
}

export async function registerUser({ fullName, email, password }) {
  const data = await api("/api/auth/register", { method: "POST", json: { full_name: fullName, email, password } });
  return { ...data, demo: false };
}

export async function requestPasswordReset({ email }) {
  return api("/api/auth/forgot-password", { method: "POST", json: { email } });
}

export async function resetPassword({ token, password }) {
  return api("/api/auth/reset-password", { method: "POST", json: { token, password } });
}
