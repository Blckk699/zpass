// Payment acceptance rule (spec §6.3). Pure: the worker feeds it chain data and the current quote.

export type OrderStatus = "awaiting" | "seen" | "paid" | "underpaid";
export type OfferType = "event" | "course" | "fundraiser";

export const QUOTE_TTL_MS = 20 * 60 * 1000;
/**
 * Accept payments within 0.1% below the quoted amount (#65: was 1%). Wallet fees are paid on top by the sender, so an
 * exact payment arrives exact; the margin only absorbs rounding in wallets that show fewer decimals.
 */
export const TOLERANCE = 0.999;
/** #65: a payment counts as on time if it is seen up to this long after the quote expires (mempool and clock lag). */
export const LATE_GRACE_MS = 10 * 60 * 1000;
/** #65: hard limit for an order. After this the price is never re-quoted; an uncovered order stays underpaid. */
export const ORDER_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** ZEC amount (in zatoshis) for a KZT price at a given KZT-per-ZEC rate. Rounds up. */
export function quoteZat(priceKzt: number, kztPerZec: number): bigint {
  if (!(kztPerZec > 0)) throw new Error("rate must be positive");
  if (!(priceKzt > 0)) throw new Error("price must be positive");
  return BigInt(Math.ceil((priceKzt / kztPerZec) * 1e8));
}

/** received >= required × TOLERANCE, in integer math (per mille). */
export function covers(receivedZat: bigint, requiredZat: bigint): boolean {
  return receivedZat * 1000n >= requiredZat * BigInt(Math.round(TOLERANCE * 1000));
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

// ---- #65: settlement with a fixed price window ----

export interface ReceivedOutput {
  zat: bigint;
  /** When the output was first seen (ms): its tx time, else block time, else the sync time. */
  at: number;
  confirmations: number;
}

export interface SettleInput {
  offerType: OfferType;
  quoteZat: bigint;
  quoteExpiresAt: number;
  createdAt: number;
  outputs: ReceivedOutput[];
  requiredConfirmations: number;
  now: number;
}

export interface Settlement {
  status: OrderStatus;
  /**
   * True when the quote expired without being covered in time, payments are confirmed and the order is younger than
   * ORDER_MAX_AGE_MS: the caller should re-quote at the current rate (fresh QUOTE_TTL_MS window) and settle again.
   */
  requote: boolean;
}

/**
 * The order is paid only if the outputs seen by the quote expiry (+ grace) cover the quote. A dust payment before the
 * expiry no longer locks the price: what is late is re-priced once, when it is first seen, for one new window.
 * Fundraisers accept any amount (how much counts on air and in totals is decided where it is shown).
 */
export function settle(p: SettleInput): Settlement {
  const total = p.outputs.reduce((s, o) => s + o.zat, 0n);
  if (p.outputs.length === 0 || total <= 0n) return { status: "awaiting", requote: false };
  const minConf = Math.min(...p.outputs.map((o) => o.confirmations));
  const confirming = minConf < p.requiredConfirmations;
  if (p.offerType === "fundraiser") return { status: confirming ? "seen" : "paid", requote: false };
  const inTime = p.outputs.filter((o) => o.at <= p.quoteExpiresAt + LATE_GRACE_MS).reduce((s, o) => s + o.zat, 0n);
  if (covers(inTime, p.quoteZat)) return { status: confirming ? "seen" : "paid", requote: false };
  if (confirming) return { status: "seen", requote: false };
  const requote = p.now > p.quoteExpiresAt + LATE_GRACE_MS && p.now <= p.createdAt + ORDER_MAX_AGE_MS;
  return { status: "underpaid", requote };
}
