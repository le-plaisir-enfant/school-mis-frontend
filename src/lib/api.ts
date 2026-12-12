export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: string[] = [],
  ) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; form?: FormData };

/** Calls the backend through the /api proxy. Throws ApiError with a readable message. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(path: string, { method = "GET", body, form }: Options = {}): Promise<T> {
  let res: Response;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      signal: ctrl.signal,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    }).finally(() => clearTimeout(t));
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new ApiError("The server took too long to respond. Try again.", 0);
    }
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }
  if (res.status === 401 && !path.startsWith("/auth/")) {
    window.location.href = "/login";
    throw new ApiError("Please sign in", 401);
  }
  const text = await res.text();
  let data: unknown = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* plain text (CSV) */
  }
  if (!res.ok) {
    const d = data as { message?: string | string[]; errors?: string[] } | null;
    const message = Array.isArray(d?.message) ? d.message.join(", ") : d?.message;
    throw new ApiError(
      message || (res.status >= 500 ? "The server could not complete this request. Try again." : "Request failed"),
      res.status,
      d?.errors ?? [],
    );
  }
  return data as T;
}

export const qs = (params: Record<string, unknown>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

/** Download a protected file (CSV export, document) using the session cookie. */
export async function download(path: string, fallbackName: string) {
  const res = await fetch(`/api${path}`, { credentials: "same-origin" });
  if (!res.ok) throw new ApiError("Could not download the file", res.status);
  const name = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(res.headers.get("content-disposition") ?? "")?.[1];
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name ? decodeURIComponent(name) : fallbackName;
  a.click();
  URL.revokeObjectURL(url);
}

export const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (v?: string | null) =>
  v ? new Date(v).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
export const fmtMoney = (v?: number | null) => `RF ${Math.round(Number(v ?? 0)).toLocaleString("en-US")}`;
export const today = () => new Date().toLocaleDateString("en-CA");
export const label = (v?: string | null) => (v ? v.replace(/_/g, " ").toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : "—");
