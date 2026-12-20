// Write guard for route handlers (#64). Server Actions have Next's own Origin check; route handlers did not.
// A state-changing request must come from this origin and, for JSON APIs, carry a JSON body. HTML forms on other
// sites cannot set `Content-Type: application/json`, and browsers always send `Origin` on cross-site POSTs.

const NO_STORE = { "cache-control": "no-store" } as const;

/** Host the request was addressed to (Caddy keeps Host; X-Forwarded-Host only if a proxy sets it). */
function requestHost(req: Request): string | null {
  return req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? (() => {
    try {
      return new URL(req.url).host;
    } catch {
      return null;
    }
  })();
}

/** True if the request is same-origin: Origin matches the host, or (no Origin) Sec-Fetch-Site says same-origin. */
export function isSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = req.headers.get("origin");
  if (origin) {
    if (origin === "null") return false;
    try {
      return new URL(origin).host === requestHost(req);
    } catch {
      return false;
    }
  }
  return site === "same-origin";
}

export function isJson(req: Request): boolean {
  return (req.headers.get("content-type") ?? "").toLowerCase().split(";")[0].trim() === "application/json";
}

/**
 * Returns a 403/415 response to send back, or null when the write may proceed.
 * `json: false` for form posts and multipart uploads (origin check only).
 */
export function guardWrite(req: Request, { json = true }: { json?: boolean } = {}): Response | null {
  if (!isSameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  if (json && !isJson(req)) return Response.json({ error: "unsupported_media_type" }, { status: 415, headers: NO_STORE });
  return null;
}

export function isHttps(req: Request): boolean {
  return new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}
