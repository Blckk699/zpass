// Payment acceptance rule (spec §6.3). Pure: the worker feeds it chain data and the current quote.

export type OrderStatus = "awaiting" | "seen" | "paid" | "underpaid";
export type OfferType = "event" | "course" | "fundraiser" | "ai";

export const QUOTE_TTL_MS = 20 * 60 * 1000;
/** Accept payments within 1% below the quoted amount. */
export const TOLERANCE = 0.99;

/** ZEC amount (in zatoshis) for a KZT price at a given KZT-per-ZEC rate. Rounds up. */
export function quoteZat(priceKzt: number, kztPerZec: number): bigint {
  if (!(kztPerZec > 0)) throw new Error("rate must be positive");
  if (!(priceKzt > 0)) throw new Error("price must be positive");
  return BigInt(Math.ceil((priceKzt / kztPerZec) * 1e8));
}

function covers(receivedZat: bigint, requiredZat: bigint): boolean {
  // received >= required * 0.99, in integer math: received * 100 >= required * 99
  return receivedZat * 100n >= requiredZat * BigInt(Math.round(TOLERANCE * 100));
}

export interface PaymentInput {
  offerType: OfferType;
  quoteZat: bigint;
  quoteExpiresAt: number;
  /** Sum of all receive outputs to the order's address. */
  receivedZat: bigint;
  /** Lowest confirmation count among those outputs (0 = mempool); null if nothing received. */
  minConfirmations: number | null;
  requiredConfirmations: number;
  /** When the payment was first seen (ms). Used against the quote expiry. */
  paidAt: number;
  /** Fresh quote at paidAt for the same KZT price, for late payments. Not used for fundraisers. */
  currentQuoteZat?: bigint;
}

export function evaluatePayment(p: PaymentInput): OrderStatus {
  if (p.receivedZat <= 0n || p.minConfirmations === null) return "awaiting";
  if (p.minConfirmations < p.requiredConfirmations) return "seen";
  if (p.offerType === "fundraiser") return "paid";
  if (p.paidAt <= p.quoteExpiresAt && covers(p.receivedZat, p.quoteZat)) return "paid";
  if (p.paidAt > p.quoteExpiresAt && p.currentQuoteZat !== undefined && covers(p.receivedZat, p.currentQuoteZat)) {
    return "paid";
  }
  return "underpaid";
}
