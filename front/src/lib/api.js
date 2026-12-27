const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function getToken() {
  return sessionStorage.getItem("culinary_token");
}

export function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem("culinary_user") || "null");
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  sessionStorage.setItem("culinary_token", token);
  sessionStorage.setItem("culinary_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("culinary_token");
  localStorage.removeItem("culinary_user");
  sessionStorage.removeItem("culinary_token");
  sessionStorage.removeItem("culinary_user");
}

export async function api(path, { method = "GET", body, headers = {} } = {}) {
  const token = getToken();
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(isForm ? {} : body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}

export async function apiBlob(path) {
  const token = getToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return response.blob();
}

export const authApi = {
  async login(identifier, password, portalRole) {
    const data = await api("/auth/login", {
      method: "POST",
      body: { identifier, password, portalRole },
    });
    setSession(data.token, data.user);
    return data;
  },
  register(payload) {
    return api("/auth/register", { method: "POST", body: payload });
  },
  me() {
    return api("/auth/me");
  },
  async logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Local sign-out should still work if the API is unavailable.
    } finally {
      clearSession();
    }
  },
};
