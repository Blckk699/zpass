// POST /api/orders { offerId, pubkey, amountKzt?, message? } → { orderId, address, amountKzt, rateKzt, quoteZat, quoteZec, uri, expiresAt }
import { guardWrite } from "@/lib/http-guard";
import { createOrder, OrderError } from "@/lib/orders";
import { orderLimited } from "./limits";
import { readJsonBody } from "@/lib/body";

export async function POST(request: Request) {
  const blocked = guardWrite(request);
  if (blocked) return blocked;
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const b = (body ?? {}) as { offerId?: unknown; pubkey?: unknown; amountKzt?: unknown; message?: unknown };
  const tooMany = orderLimited(request, typeof b.offerId === "string" ? b.offerId : "");
  if (tooMany) return tooMany;
  try {
    const order = await createOrder({
      offerId: typeof b.offerId === "string" ? b.offerId : "",
      pubkey: typeof b.pubkey === "string" ? b.pubkey : "",
      amountKzt: b.amountKzt === undefined || b.amountKzt === null ? undefined : Number(b.amountKzt),
      // Stream donations (#36): optional donor message, validated in createOrder.
      message: typeof b.message === "string" ? b.message : undefined,
    });
    return Response.json(order, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.code, message: e.message }, { status: e.status });
    console.error("createOrder failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "internal" }, { status: 500 });
  }
}
