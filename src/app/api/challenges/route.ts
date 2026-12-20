// POST /api/challenges { offerId, purpose: "checkin" | "access", checkerToken? } → { id, expiresAt }
import { guardWrite } from "@/lib/http-guard";
import { createChallenge, isPurpose } from "@/lib/challenges";
import { limited } from "./rate-limit";
import { readJsonBody } from "@/lib/body";

export async function POST(req: Request) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const tooMany = limited("create", req);
  if (tooMany) return tooMany;
  const body = (await readJsonBody(req).catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.offerId !== "string" || !isPurpose(body.purpose))
    return Response.json({ error: "bad_request" }, { status: 400 });
  const checkerToken = typeof body.checkerToken === "string" ? body.checkerToken : undefined;
  const r = createChallenge(body.offerId, body.purpose, checkerToken);
  if (!r.ok) {
    const status = r.error === "unknown_offer" ? 404 : r.error === "forbidden" ? 403 : 400;
    return Response.json({ error: r.error }, { status });
  }
  return Response.json({ id: r.id, expiresAt: r.expiresAt });
}
