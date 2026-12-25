const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export async function request(path, options = {}) {
  const accessToken = localStorage.getItem("ticketflow_access_token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...options,
    headers,
  });

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || data?.message || `Request failed with status ${response.status}`);
    error.response = { data, status: response.status };
    throw error;
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    request("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  refresh: () => request("/api/v1/auth/refresh", { method: "POST" }),
  logout: () => request("/api/v1/auth/logout", { method: "POST" }),
  me: () => request("/api/v1/users/me"),
  updateProfile: (payload) =>
    request("/api/v1/users/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  changePassword: (payload) =>
    request("/api/v1/users/me/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email) =>
    request("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload) =>
    request("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
