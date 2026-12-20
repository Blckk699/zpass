// Orders (ticket #2): create an order with a fresh address and a 20-minute ZEC quote, and the public order view.
// Server-side only. Contract: see CONTRIBUTING.md "Orders (#2)".
import { and, count, eq, or } from "drizzle-orm";
import { getDb, type DB } from "../db";
import { offers, orders, organizers, type OfferType, type OrderStatus } from "../db/schema";
import { newId } from "./ids";
import { QUOTE_TTL_MS, quoteZat } from "./payment";
import { hasPaidOrder, memberCount } from "./membership";
import { buildZip321, encodeMemo, fingerprint, isTransparent, zatToZec } from "./protocol";
import { getKztPerZec } from "./rates";
import { sanitizeDonorMessage } from "./stream-message";
import { Zecd } from "./zecd";

const PUBKEY_HEX = /^[0-9a-f]{64}$/;
/** Fundraiser donations: sane bounds in whole tenge. */
export const MIN_DONATION_KZT = 100;
export const MAX_DONATION_KZT = 10_000_000;

export type OrderErrorCode =
  | "bad_request"
  | "bad_pubkey"
  | "bad_amount"
  | "bad_message"
  | "unknown_offer"
  | "sold_out"
  | "rate_unavailable"
  | "wallet_unavailable";

export class OrderError extends Error {
  constructor(
    public code: OrderErrorCode,
    public status: number,
    message: string = code,
  ) {
    super(message);
  }
}

export interface OrderDeps {
  db?: DB;
  zecd?: Pick<Zecd, "newAddress">;
  rate?: () => Promise<number>;
  now?: () => number;
}

export interface CreateOrderInput {
  offerId: string;
  pubkey: string;
  amountKzt?: number;
  /** Stream donations (#36) only: donor message, carried in the memo after the ZPASS1 line. */
  message?: string;
}

export interface CreatedOrder {
  orderId: string;
  address: string;
  amountKzt: number;
  rateKzt: number;
  quoteZat: number;
  quoteZec: string;
  uri: string;
  expiresAt: number;
  /** Extra (not in the original contract): lets startPurchase store StoredPass.offerTitle. */
  offerTitle: string;
}

/** ZIP-321 URI for an order (spec §6.2): amount, ZPASS1 memo (+ donor message for streams, #36), offer title as message. */
export function orderUri(
  o: { address: string; quoteZat: number; pubkey: string; donorMessage?: string | null },
  offerTitle: string,
): string {
  return buildZip321({
    address: o.address,
    amountZat: BigInt(o.quoteZat),
    memo: encodeMemo(o.pubkey, o.donorMessage),
    message: offerTitle,
  });
}

/** Number of paid orders of an offer (sold-out check for events). */
export function paidCount(db: DB, offerId: string): number {
  const [row] = db
    .select({ n: count() })
    .from(orders)
    .where(and(eq(orders.offerId, offerId), eq(orders.status, "paid")))
    .all();
  return row?.n ?? 0;
}

export async function createOrder(input: CreateOrderInput, deps: OrderDeps = {}): Promise<CreatedOrder> {
  const db = deps.db ?? getDb();
  const now = (deps.now ?? Date.now)();

  if (!input || typeof input.offerId !== "string" || !input.offerId) throw new OrderError("bad_request", 400, "offerId required");
  const pubkey = typeof input.pubkey === "string" ? input.pubkey.toLowerCase() : "";
  if (!PUBKEY_HEX.test(pubkey)) throw new OrderError("bad_pubkey", 400, "pubkey must be 32 bytes hex");

  // Accept the offer id, or its slug (handy for demos and scripts).
  const offer = db
    .select()
    .from(offers)
    .where(or(eq(offers.id, input.offerId), eq(offers.slug, input.offerId)))
    .get();
  if (!offer) throw new OrderError("unknown_offer", 404);
  const organizer = db.select().from(organizers).where(eq(organizers.id, offer.organizerId)).get();
  if (!organizer) throw new OrderError("unknown_offer", 404);

  let amountKzt: number;
  if (offer.type === "fundraiser") {
    const a = Number(input.amountKzt);
    if (!Number.isInteger(a) || a < MIN_DONATION_KZT || a > MAX_DONATION_KZT) {
      throw new OrderError("bad_amount", 400, `amountKzt must be a whole number ${MIN_DONATION_KZT}..${MAX_DONATION_KZT}`);
    }
    amountKzt = a;
  } else {
    if (!offer.priceKzt || offer.priceKzt <= 0) throw new OrderError("unknown_offer", 404, "offer has no price");
    amountKzt = offer.priceKzt;
  }

  let donorMessage: string | null = null;
  if (input.message !== undefined && input.message !== null && input.message !== "") {
    if (!offer.overlayToken) throw new OrderError("bad_message", 400, "messages are only for stream donations");
    const m = sanitizeDonorMessage(input.message);
    if (!m.ok) throw new OrderError("bad_message", 400, m.error);
    donorMessage = m.message;
  }

  if (offer.type === "event" && offer.capacity != null) {
    // Memberships (#41): capacity counts members; a renewal (same pubkey, already paid once) is always allowed.
    const full = offer.validityDays
      ? !hasPaidOrder(offer.id, pubkey, db) && memberCount(offer.id, db) >= offer.capacity
      : paidCount(db, offer.id) >= offer.capacity;
    if (full) throw new OrderError("sold_out", 409);
  }

  let rateKzt: number;
  try {
    rateKzt = await (deps.rate ?? (() => getKztPerZec()))();
  } catch {
    throw new OrderError("rate_unavailable", 503);
  }

  let address: string;
  try {
    address = await (deps.zecd ?? new Zecd()).newAddress(organizer.zecdWallet);
  } catch {
    throw new OrderError("wallet_unavailable", 503);
  }
  if (!address || isTransparent(address)) throw new OrderError("wallet_unavailable", 503, "wallet returned a transparent address");

  const qZat = Number(quoteZat(amountKzt, rateKzt));
  const id = newId();
  const expiresAt = now + QUOTE_TTL_MS;
  db.insert(orders)
    .values({
      id,
      offerId: offer.id,
      pubkey,
      address,
      quoteZat: qZat,
      quoteRateKzt: rateKzt,
      quoteExpiresAt: expiresAt,
      amountKzt,
      status: "awaiting",
      donorMessage,
      createdAt: now,
    })
    .run();

  return {
    orderId: id,
    address,
    amountKzt,
    rateKzt,
    quoteZat: qZat,
    quoteZec: zatToZec(qZat),
    uri: orderUri({ address, quoteZat: qZat, pubkey, donorMessage }, offer.title),
    expiresAt,
    offerTitle: offer.title,
  };
}

/** Public order view (GET /api/orders/:id), exactly the contract shape. Never the pubkey, never the address. */
export interface OrderPublic {
  id: string;
  offerId: string;
  status: OrderStatus;
  amountKzt: number;
  quoteZat: number;
  receivedZat: number;
  expiresAt: number;
  txid: string | null;
  blockHeight: number | null;
  fingerprint: string;
  memoPubkeyMatch: boolean | null;
}

export interface OrderRecord {
  order: typeof orders.$inferSelect;
  offer: typeof offers.$inferSelect;
}

export function loadOrder(id: string, db: DB = getDb()): OrderRecord | null {
  if (typeof id !== "string" || !/^[0-9a-f]{32}$/.test(id)) return null;
  const row = db.select().from(orders).innerJoin(offers, eq(orders.offerId, offers.id)).where(eq(orders.id, id)).get();
  return row ? { order: row.orders, offer: row.offers } : null;
}

export function toPublic({ order }: OrderRecord): OrderPublic {
  return {
    id: order.id,
    offerId: order.offerId,
    status: order.status,
    amountKzt: order.amountKzt,
    quoteZat: order.quoteZat,
    receivedZat: order.receivedZat,
    expiresAt: order.quoteExpiresAt,
    txid: order.txid,
    blockHeight: order.blockHeight,
    fingerprint: fingerprint(order.pubkey),
    memoPubkeyMatch: order.memoPubkeyMatch,
  };
}

/** What the /pay page renders: the public view plus the order's own payment request. */
export interface PayView extends OrderPublic {
  offerType: OfferType;
  offerTitle: string;
  offerSlug: string;
  rateKzt: number;
  quoteZec: string;
  uri: string;
}

export function toPayView(rec: OrderRecord): PayView {
  return {
    ...toPublic(rec),
    offerType: rec.offer.type,
    offerTitle: rec.offer.title,
    offerSlug: rec.offer.slug,
    rateKzt: rec.order.quoteRateKzt,
    quoteZec: zatToZec(rec.order.quoteZat),
    uri: orderUri(rec.order, rec.offer.title),
  };
}
