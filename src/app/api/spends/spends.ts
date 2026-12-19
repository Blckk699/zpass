// Spending report (ticket #9): totals and spend lists for fundraiser pages and the organizer dashboard.
// Spends are filled by the worker (src/lib/sync.ts) from the organizer wallet's outgoing `send` entries;
// this module only reads them and lets the organizer attach a spend to a fundraiser and label it.
// Server-only. Recipient addresses are never stored or returned.
import { and, eq, isNull, sql } from "drizzle-orm";
import type { DB } from "../../../db";
import { offers, orders, spends } from "../../../db/schema";

export const LABEL_MAX = 140;

export interface PublicSpend {
  txid: string;
  outindex: number;
  amountZat: number;
  /** Unix ms of the block (or of first sighting while unconfirmed). Shown as a day only. */
  at: number;
  confirmed: boolean;
  label: string | null;
}

export interface FundraiserTotals {
  raisedZat: number;
  spentZat: number;
  /** raised − spent; negative when the organizer spent more than this fundraiser raised. */
  remainingZat: number;
}

export interface UnattachedSummary {
  count: number;
  amountZat: number;
}

/** Raised = paid donations to the fundraiser; spent = spends attached to it. */
export function fundraiserTotals(db: DB, offerId: string): FundraiserTotals {
  const raised = db
    .select({ s: sql<number>`coalesce(sum(${orders.receivedZat}), 0)` })
    .from(orders)
    .where(and(eq(orders.offerId, offerId), eq(orders.status, "paid")))
    .get();
  const spent = db
    .select({ s: sql<number>`coalesce(sum(${spends.amountZat}), 0)` })
    .from(spends)
    .where(eq(spends.offerId, offerId))
    .get();
  const raisedZat = Number(raised?.s ?? 0);
  const spentZat = Number(spent?.s ?? 0);
  return { raisedZat, spentZat, remainingZat: raisedZat - spentZat };
}

function toPublic(r: typeof spends.$inferSelect): PublicSpend {
  return {
    txid: r.txid,
    outindex: r.outindex,
    amountZat: r.amountZat,
    at: r.blockTime ?? r.createdAt,
    confirmed: r.blockHeight != null,
    label: r.label,
  };
}

const newestFirst = (a: PublicSpend, b: PublicSpend) => b.at - a.at || a.txid.localeCompare(b.txid) || a.outindex - b.outindex;

/** Spends attached to one fundraiser, newest first. */
export function fundraiserSpends(db: DB, offerId: string): PublicSpend[] {
  return db.select().from(spends).where(eq(spends.offerId, offerId)).all().map(toPublic).sort(newestFirst);
}

/** Outgoing payments of the organizer wallet not attached to any fundraiser (shown as a count on public pages). */
export function unattachedSummary(db: DB, organizerId: string): UnattachedSummary {
  const r = db
    .select({ n: sql<number>`count(*)`, s: sql<number>`coalesce(sum(${spends.amountZat}), 0)` })
    .from(spends)
    .where(and(eq(spends.organizerId, organizerId), isNull(spends.offerId)))
    .get();
  return { count: Number(r?.n ?? 0), amountZat: Number(r?.s ?? 0) };
}

export interface OrganizerSpend extends PublicSpend {
  offerId: string | null;
}

/** All spends of one organizer for the dashboard, newest first. */
export function organizerSpends(db: DB, organizerId: string): OrganizerSpend[] {
  return db
    .select()
    .from(spends)
    .where(eq(spends.organizerId, organizerId))
    .all()
    .map((r) => ({ ...toPublic(r), offerId: r.offerId }))
    .sort(newestFirst);
}

/** The organizer's fundraisers, for the "attach to" picker. */
export function organizerFundraisers(db: DB, organizerId: string) {
  return db
    .select({ id: offers.id, title: offers.title, slug: offers.slug })
    .from(offers)
    .where(and(eq(offers.organizerId, organizerId), eq(offers.type, "fundraiser")))
    .orderBy(offers.createdAt)
    .all();
}

export class SpendError extends Error {
  constructor(
    public code: "bad_request" | "label_too_long" | "not_found" | "bad_offer",
    public status: number,
  ) {
    super(code);
  }
}

export interface SpendUpdate {
  offerId: string | null;
  label: string | null;
}

/** Validates a PUT body. Empty label → null. Throws SpendError. */
export function parseSpendUpdate(body: unknown): SpendUpdate {
  if (!body || typeof body !== "object") throw new SpendError("bad_request", 400);
  const b = body as Record<string, unknown>;
  const offerId = b.offerId === undefined || b.offerId === null || b.offerId === "" ? null : b.offerId;
  const label = b.label === undefined || b.label === null ? "" : b.label;
  if ((offerId !== null && typeof offerId !== "string") || typeof label !== "string") throw new SpendError("bad_request", 400);
  // Collapse whitespace and drop control characters so a label is always one plain line.
  const clean = label.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if ([...clean].length > LABEL_MAX) throw new SpendError("label_too_long", 400);
  return { offerId, label: clean || null };
}

/**
 * Attach a spend to a fundraiser and label it. Only the organizer whose wallet made the spend may do this,
 * and only to one of their own fundraisers. Unknown or foreign spends are both reported as not_found.
 */
export function updateSpend(db: DB, organizerId: string, txid: string, outindex: number, upd: SpendUpdate) {
  const row = db
    .select()
    .from(spends)
    .where(and(eq(spends.txid, txid), eq(spends.outindex, outindex), eq(spends.organizerId, organizerId)))
    .get();
  if (!row) throw new SpendError("not_found", 404);
  if (upd.offerId !== null) {
    const offer = db
      .select({ id: offers.id })
      .from(offers)
      .where(and(eq(offers.id, upd.offerId), eq(offers.organizerId, organizerId), eq(offers.type, "fundraiser")))
      .get();
    if (!offer) throw new SpendError("bad_offer", 400);
  }
  db.update(spends)
    .set({ offerId: upd.offerId, label: upd.label })
    .where(and(eq(spends.txid, txid), eq(spends.outindex, outindex)))
    .run();
  return { ...toPublic({ ...row, offerId: upd.offerId, label: upd.label }), offerId: upd.offerId };
}
