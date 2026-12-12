export const TOKEN_KEY = "r53_token";

/** Fired when the backend says our session is no longer valid. AuthProvider listens for it. */
export const AUTH_EXPIRED_EVENT = "auth:expired";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface ValidationDetail {
  loc?: string[];
  msg: string;
}

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    // Our own errors come back as a plain string, FastAPI's validation errors as a list.
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((d: ValidationDetail) => `${(d.loc || []).slice(1).join(".")}: ${d.msg}`)
        .join("; ");
    }
  } catch {
    // body wasn't JSON, fall through to the generic message
  }
  return `Request failed (${res.status})`;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await fetch(path, {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  // A 401 from the login endpoint just means a wrong password, not an expired session.
  if (res.status === 401 && !path.startsWith("/api/auth/login")) {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
  if (!res.ok) throw new ApiError(res.status, await readErrorMessage(res));
  if (res.status === 204) return undefined as T;
  return res.json();
}

type QueryValue = string | number | undefined | null;

/** Build "?a=1&b=2", skipping empty values. Returns "" when nothing is left. */
export function toQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
