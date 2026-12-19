// POST /api/orders { offerId, pubkey, amountKzt? } → { orderId, address, amountKzt, rateKzt, quoteZat, quoteZec, uri, expiresAt }
import { createOrder, OrderError } from "@/lib/orders";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const b = (body ?? {}) as { offerId?: unknown; pubkey?: unknown; amountKzt?: unknown };
  try {
    const order = await createOrder({
      offerId: typeof b.offerId === "string" ? b.offerId : "",
      pubkey: typeof b.pubkey === "string" ? b.pubkey : "",
      amountKzt: b.amountKzt === undefined || b.amountKzt === null ? undefined : Number(b.amountKzt),
    });
    return Response.json(order, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.code, message: e.message }, { status: e.status });
    console.error("createOrder failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "internal" }, { status: 500 });
  }
}
