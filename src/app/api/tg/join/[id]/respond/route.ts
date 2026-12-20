// POST /api/tg/join/:id/respond { orderId, pubkey, sig } → { ok, reason? }
// The buyer's browser signs `ZPASS1|telegram|<id>|<offerId>` with the pass key; the bot then sends the invite.
import { guardWrite } from "@/lib/http-guard";
import { getDb } from "@/db";
import { respondJoin } from "@/lib/tg/access";
import { tgLimited } from "../../../limits";
import { readJsonBody } from "@/lib/body";

export async function POST(req: Request, ctx: RouteContext<"/api/tg/join/[id]/respond">) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const tooMany = tgLimited("join", req);
  if (tooMany) return tooMany;
  const { id } = await ctx.params;
  const body = (await readJsonBody(req).catch(() => null)) as Record<string, unknown> | null;
  if (
    !body ||
    typeof body.orderId !== "string" ||
    typeof body.pubkey !== "string" ||
    typeof body.sig !== "string" ||
    body.orderId.length > 128 ||
    body.pubkey.length > 128 ||
    body.sig.length > 256
  )
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  const r = await respondJoin(getDb(), id, { orderId: body.orderId, pubkey: body.pubkey, sig: body.sig, rebind: body.rebind === true });
  if (!r) return Response.json({ ok: false, reason: "expired" }, { status: 404 });
  return Response.json(r.ok ? { ok: true } : { ok: false, reason: r.reason }, { headers: { "Cache-Control": "no-store" } });
}
