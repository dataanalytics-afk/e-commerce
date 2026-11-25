const API_BASE = process.env.NEXT_PUBLIC_API_URL;

type ApiOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
  skipAuth?: boolean;
  headers?: Record<string, string>;
};

export type ApiFieldError = { field: string; message: string };

export class ApiError extends Error {
  status: number;
  errors: ApiFieldError[];

  constructor(
    message: string,
    status: number,
    errors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("oltimo_token");
}

function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("oltimo_refresh_token");
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return null;

  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await res.json();
      if (!res.ok) {
        localStorage.removeItem("oltimo_token");
        localStorage.removeItem("oltimo_refresh_token");
        localStorage.removeItem("oltimo_user");
        return null;
      }

      localStorage.setItem("oltimo_token", data.data.accessToken);
      localStorage.setItem("oltimo_refresh_token", data.data.refreshToken);
      return data.data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetch(
  endpoint: string,
  options: ApiOptions = {},
): Promise<Response> {
  const { method = "GET", body, token, skipAuth = false, headers: extraHeaders = {} } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extraHeaders,
  };

  const authToken = skipAuth ? null : (token ?? getStoredAccessToken());
  if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

  let res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && !skipAuth && !endpoint.startsWith("/auth/")) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      res = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    }
  }

  return res;
}

export async function api<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const res = await apiFetch(endpoint, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || "Something went wrong", res.status, Array.isArray(data.errors) ? data.errors : []);
  return data as T;
}
/** A readable message from anything thrown, with a fallback */
export function errorMessage(err: unknown, fallback = "Something went wrong") {
  return err instanceof Error && err.message ? err.message : fallback;
}
