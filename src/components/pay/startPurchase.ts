"use client";
// Shared buy helper (contract #2): generate the pass key in the browser, create the order, keep the pass in
// IndexedDB and go to /pay/<orderId>. Used by the offer page buy buttons (tickets #5–#8).
import { generatePassKey } from "@/lib/crypto";
import { savePass } from "@/lib/pass-store";

export type PurchaseErrorCode =
  | "bad_request"
  | "bad_pubkey"
  | "bad_amount"
  | "bad_message"
  | "unknown_offer"
  | "sold_out"
  | "too_many_orders"
  | "rate_limited"
  | "rate_unavailable"
  | "wallet_unavailable"
  | "storage_unavailable"
  | "network"
  | "internal";

export class PurchaseError extends Error {
  constructor(public code: PurchaseErrorCode) {
    super(code);
  }
}

export interface StartPurchaseOptions {
  /** Stored with the pass (StoredPass.offerTitle) so /p and /my can show it without a request. */
  offerTitle?: string;
  /** Buying for someone else (#42): marks the stored pass so /pay leads to the gift card. */
  gift?: boolean;
  /** Override navigation (e.g. Next router.push). Defaults to a full page load. */
  navigate?: (url: string) => void;
  /** Stream donations (#36): donor message for the memo. */
  message?: string;
}

/** Returns the new orderId after saving the pass and starting navigation. Throws PurchaseError. */
export async function startPurchase(offerId: string, amountKzt?: number, opts: StartPurchaseOptions = {}): Promise<string> {
  const key = await generatePassKey();
  let res: Response;
  try {
    res = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ offerId, pubkey: key.pubkeyHex, ...(amountKzt !== undefined ? { amountKzt } : {}), ...(opts.message ? { message: opts.message } : {}) }),
    });
  } catch {
    throw new PurchaseError("network");
  }
  const body = (await res.json().catch(() => ({}))) as { orderId?: string; offerTitle?: string; error?: PurchaseErrorCode };
  if (!res.ok || !body.orderId) throw new PurchaseError(body.error ?? "internal");

  try {
    await savePass({
      orderId: body.orderId,
      offerId,
      offerTitle: opts.offerTitle ?? body.offerTitle,
      ...(opts.gift ? { gift: true } : {}),
      secretHex: key.secretHex,
      pubkeyHex: key.pubkeyHex,
      createdAt: Date.now(),
    });
  } catch {
    // Without a stored key the pass would be lost: do not send the buyer to pay.
    throw new PurchaseError("storage_unavailable");
  }

  const url = `/pay/${body.orderId}`;
  (opts.navigate ?? ((u: string) => window.location.assign(u)))(url);
  return body.orderId;
}
