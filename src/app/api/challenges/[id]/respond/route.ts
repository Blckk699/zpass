// POST /api/challenges/:id/respond { orderId, pubkey, sig } → { ok, reason? }
// On access success sets the httpOnly cookie `zpass_access` (24 h).
import { guardWrite } from "@/lib/http-guard";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, ACCESS_SESSION_TTL_MS, respond } from "@/lib/challenges";
import { limited } from "../../rate-limit";
import { readJsonBody } from "@/lib/body";

export async function POST(req: Request, ctx: RouteContext<"/api/challenges/[id]/respond">) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const tooMany = limited("respond", req);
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

  const r = await respond(id, { orderId: body.orderId, pubkey: body.pubkey.toLowerCase(), sig: body.sig.toLowerCase() });
  if (!r) return Response.json({ ok: false, reason: "expired" }, { status: 404 });
  if (!r.ok) return Response.json({ ok: false, reason: r.reason });

  if (r.accessToken) {
    (await cookies()).set(ACCESS_COOKIE, r.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(ACCESS_SESSION_TTL_MS / 1000),
    });
  }
  return Response.json({ ok: true });
}
