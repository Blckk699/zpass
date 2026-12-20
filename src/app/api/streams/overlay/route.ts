// GET /api/streams/overlay?after=<cursor>  (header `x-overlay-token: <token>`) → { cursor, alerts: [{ key, amountZat, message }] }
// Feed for the OBS alert overlay (#36). The token travels in a header, never in the URL, so it stays out of access logs.
// Without `after` it returns only the current cursor (a fresh overlay does not replay old donations).
import { getDb } from "@/db";
import { loadStreamByOverlayToken, overlayFeed } from "@/lib/stream";
import { syncIfStale } from "@/lib/sync";

export async function GET(request: Request) {
  const token = request.headers.get("x-overlay-token") ?? "";
  const db = getDb();
  const stream = loadStreamByOverlayToken(db, token);
  if (!stream) return Response.json({ error: "unknown_overlay" }, { status: 404, headers: { "cache-control": "no-store" } });
  await syncIfStale(stream.organizerId, 4000);
  const after = new URL(request.url).searchParams.get("after");
  return Response.json(overlayFeed(db, stream.id, after), { headers: { "cache-control": "no-store" } });
}
