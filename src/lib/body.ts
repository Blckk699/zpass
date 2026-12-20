// Request body limits for JSON route handlers (#63). Next does not cap route handler bodies, so `req.json()`
// would buffer whatever a client sends. This reads at most `max` bytes, stops early on a larger body (even when
// Content-Length is missing or lies) and then parses JSON. Rejects like `req.json()` does on any failure.

/** Default cap for JSON API bodies. */
export const JSON_BODY_MAX = 64 * 1024;

export class BodyTooLarge extends Error {
  constructor() {
    super("body_too_large");
  }
}

export async function readBody(req: Request, max = JSON_BODY_MAX): Promise<string> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > max) throw new BodyTooLarge();
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      throw new BodyTooLarge();
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/** `req.json()` with a size cap. */
export async function readJsonBody(req: Request, max = JSON_BODY_MAX): Promise<unknown> {
  return JSON.parse(await readBody(req, max));
}
