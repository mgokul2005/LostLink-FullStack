// One place for every call to the Spring Boot backend.
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api"
).replace(/\/$/, "");

const TOKEN_KEY = "lostlink_token";

export const getToken = () => window.localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => window.localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => window.localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = "GET", body, formData } = {}) {
  const headers = {};
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check that the backend is running on port 8080.",
      0,
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // the backend sends { message }, older code used { error }
    const message =
      data?.message ||
      (typeof data?.error === "string" && data.error !== "Unauthorized" ? data.error : "") ||
      (response.status === 401
        ? "Please log in to continue."
        : response.status === 403
          ? "You do not have permission to do that."
          : "Something went wrong. Please try again.");

    if (response.status === 401 && token && !path.startsWith("/auth/")) {
      clearToken();
      window.dispatchEvent(new Event("lostlink:unauthorized"));
    }

    throw new ApiError(message, response.status);
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  del: (path) => request(path, { method: "DELETE" }),
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/images/upload", { method: "POST", formData });
  },
};
