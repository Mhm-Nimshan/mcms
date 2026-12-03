import { getActiveMosqueId } from "./mosque-store";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100/api/v1";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** Internal — prevents infinite refresh loops. */
  _isRetry?: boolean;
}

/**
 * `NEXT_PUBLIC_API_URL` is an absolute URL in local development
 * (http://localhost:4100/api/v1) but a same-origin path in production
 * (/api/v1, because the API is served from the same domain as the UI), so a
 * relative value is resolved against the page's origin.
 */
function resolveApiBase(): string {
  const base = API_URL.replace(/\/?$/, "/");
  if (/^https?:\/\//i.test(base)) return base;
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  return new URL(base, origin).toString();
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(path.replace(/^\//, ""), resolveApiBase());
  const merged = { ...query };
  if (merged.mosqueId === undefined) {
    const activeMosqueId = getActiveMosqueId();
    if (activeMosqueId) merged.mosqueId = activeMosqueId;
  }
  for (const [key, value] of Object.entries(merged)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(buildUrl("auth/refresh"), {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, _isRetry } = options;

  const res = await fetch(buildUrl(path, query), {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (res.status === 401 && !_isRetry && typeof window !== "undefined") {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return request<T>(path, { ...options, _isRetry: true });
    }
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new ApiError(401, "Not authenticated");
  }

  if (res.status === 204) return undefined as T;

  const contentType = res.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json") ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "message" in data && String((data as { message: unknown }).message)) ||
      res.statusText ||
      "Request failed";
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

export const apiClient = {
  get: <T>(path: string, query?: RequestOptions["query"]) => request<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: unknown, query?: RequestOptions["query"]) =>
    request<T>(path, { method: "POST", body, query }),
  patch: <T>(path: string, body?: unknown, query?: RequestOptions["query"]) =>
    request<T>(path, { method: "PATCH", body, query }),
  delete: <T>(path: string, query?: RequestOptions["query"]) => request<T>(path, { method: "DELETE", query }),

  /** Multipart upload — used by the document upload endpoint. */
  async postForm<T>(path: string, formData: FormData, query?: RequestOptions["query"]): Promise<T> {
    const res = await fetch(buildUrl(path, query), {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message =
        (data && typeof data === "object" && "message" in data && String((data as { message: unknown }).message)) ||
        res.statusText;
      throw new ApiError(res.status, message ?? "Upload failed", data);
    }
    return data as T;
  },

  downloadUrl(path: string, query?: RequestOptions["query"]): string {
    return buildUrl(path, query);
  },
};
