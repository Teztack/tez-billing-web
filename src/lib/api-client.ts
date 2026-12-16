/*
  File: lib/api-client.ts — every call to the backend goes through request().

  - Browser: relative /api/… (Next rewrites it to the API, cookies stay same-site).
  - Server components: absolute API_URL, passed in by the caller (lib stays env-free).
  - Errors: the backend's shape { error: { code, message, requestId } } becomes an
    ApiError, so screens can show the message and support can quote the requestId.
*/

export interface ApiErrorBody {
  error: { code: string; message: string; requestId?: string; details?: unknown };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface RequestOptions extends RequestInit {
  /** Absolute API origin for server-side calls; omit in the browser. */
  baseUrl?: string;
}

const isErrorBody = (v: unknown): v is ApiErrorBody => typeof v === "object" && v !== null && "error" in v;

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { baseUrl = "", headers, ...init } = options;
  // In a browser, relative paths are resolved against the page (explicit so non-browser fetches behave the same)
  const origin = !baseUrl && typeof window !== "undefined" ? window.location.origin : baseUrl;
  const res = await fetch(`${origin}${path}`, {
    ...init,
    credentials: "include",
    headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...headers },
  });
  const text = await res.text();
  const body: unknown = text ? JSON.parse(text) : null;
  if (!res.ok) {
    if (isErrorBody(body)) throw new ApiError(res.status, body.error.code, body.error.message, body.error.requestId);
    throw new ApiError(res.status, "unknown", `Request failed (${res.status})`);
  }
  return body as T;
}

export type Zone = "public" | "account" | "admin";

/** /api/<slug>/<zone><path> — every tenant API route. */
export const apiPath = (slug: string, zone: Zone, path: string): string => `/api/${slug}/${zone}${path}`;
