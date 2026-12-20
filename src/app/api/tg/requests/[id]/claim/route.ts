// POST /api/tg/requests/:id/claim { prefer?: number, token?: string } → { claimToken, idx, shortId, status, quoteZat, quoteZec, uri }
// Gives the payer a share: a fresh address of the requester's own wallet and its amount.
import { guardWrite } from "@/lib/http-guard";
import { getDb } from "@/db";
import { getKztPerZec } from "@/lib/rates";
import { claimSlot } from "@/lib/tg/requests";
import { Zecd } from "@/lib/zecd";
import { tgLimited } from "../../../limits";
import { readJsonBody } from "@/lib/body";

export async function POST(req: Request, ctx: RouteContext<"/api/tg/requests/[id]/claim">) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const tooMany = tgLimited("claim", req);
  if (tooMany) return tooMany;
  const { id } = await ctx.params;
  const body = (await readJsonBody(req).catch(() => ({}))) as { prefer?: unknown; token?: unknown };
  // #66: a share is asked for again only with the claim token this browser got for it.
  const idx = Number.isInteger(body?.prefer) && (body.prefer as number) >= 0 && (body.prefer as number) < 100 ? (body.prefer as number) : undefined;
  const prefer = idx !== undefined && typeof body?.token === "string" ? { idx, token: body.token } : undefined;
  const r = await claimSlot(getDb(), id, prefer, { zecd: new Zecd(), rate: () => getKztPerZec() });
  if (!r.ok) return Response.json({ error: r.error }, { status: r.error === "unknown" ? 404 : r.error === "full" ? 409 : 503 });
  return Response.json(r.slot, { headers: { "Cache-Control": "no-store" } });
}
