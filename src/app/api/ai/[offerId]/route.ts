// POST /api/ai/:offerId — one signed ZPass AI request (#38).
// Body: { product: "tutor"|"translate", text, target?, orderId, ts, nonce, sig } (see src/lib/ai/protocol.ts).
// → { ok: true, answer, remaining, credits } | { ok: false, error, remaining? }
// Never logs the body: prompts and pass ids stay out of logs.
import { aiErrorStatus, handleAiRequest } from "@/lib/ai/engine";

export async function POST(req: Request, ctx: RouteContext<"/api/ai/[offerId]">) {
  const { offerId } = await ctx.params;
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 16_000) return Response.json({ ok: false, error: "bad_request" }, { status: 413 });
  const body = await req.json().catch(() => null);
  const r = await handleAiRequest(offerId, body);
  if (!r.ok) return Response.json(r, { status: aiErrorStatus(r.error) });
  return Response.json({ ok: true, answer: r.answer, remaining: r.remaining, credits: r.credits });
}
