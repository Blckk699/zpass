// Payment sync (spec §6.3, ticket #2): reads an organizer wallet's z_listtransactions and recomputes every order
// of that organizer from scratch. Matching is by receiving address; the ZPASS1 memo only sets memoPubkeyMatch.
// Outgoing `send` entries are upserted into `spends` (labels are owned by ticket #9). Server-side only.
import { and, eq, isNull, ne, or } from "drizzle-orm";
import { getDb, type DB } from "../db";
import { offers, orders, organizers, spends, syncState } from "../db/schema";
import { QUOTE_TTL_MS, quoteZat, settle, type OrderStatus } from "./payment";
import { canReserveSeat } from "./orders";
import { parseMemo } from "./protocol";
import { getKztPerZec } from "./rates";
import { Zecd, type ZTx } from "./zecd";

/** z_listtransactions entry with the extra fields zecd returns (seen live on testnet). */
export type ZTxFull = ZTx & { blockheight?: number; blocktime?: number; change?: boolean };

export interface SyncDeps {
  db?: DB;
  zecd?: Pick<Zecd, "listTx">;
  /** KZT per ZEC now, for late payments. */
  rate?: () => Promise<number>;
  now?: () => number;
  /** How many wallet entries to read per pass. */
  txCount?: number;
}

export interface SyncResult {
  organizerId: string;
  ordersUpdated: number;
  spendsUpserted: number;
}

const key = (t: ZTx) => `${t.txid}:${t.outindex}`;

function memoText(t: ZTx): string | undefined {
  if (t.memoStr) return t.memoStr;
  if (t.memo && /^[0-9a-f]+$/i.test(t.memo) && !/^f6/i.test(t.memo)) {
    try {
      return Buffer.from(t.memo, "hex").toString("utf8");
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Pure-ish core of a sync pass: apply one wallet listing to the DB. Exported for tests. */
export async function applyTransactions(
  db: DB,
  organizerId: string,
  txs: ZTxFull[],
  opts: { now: number; rate: () => Promise<number> },
): Promise<SyncResult> {
  const { now } = opts;

  // Receive outputs grouped by address, deduplicated by txid + outindex. Change is not a payment.
  const byAddress = new Map<string, Map<string, ZTxFull>>();
  for (const t of txs) {
    if (t.category !== "receive" || t.change || !t.address || !(t.amountZat > 0)) continue;
    let m = byAddress.get(t.address);
    if (!m) byAddress.set(t.address, (m = new Map()));
    m.set(key(t), t);
  }

  const rows = db
    .select({ order: orders, offer: offers })
    .from(orders)
    .innerJoin(offers, eq(orders.offerId, offers.id))
    // #63: only unfinished orders. A paid order never changes, except a mempool-paid one still waiting for its block.
    .where(and(eq(offers.organizerId, organizerId), or(ne(orders.status, "paid"), isNull(orders.blockHeight))))
    .all();

  let rate: number | null | undefined; // fetched at most once per pass, only if a late payment needs it
  const currentRate = async () => {
    if (rate === undefined) rate = await opts.rate().catch(() => null);
    return rate;
  };

  let ordersUpdated = 0;
  for (const { order, offer } of rows) {
    const outs = [...(byAddress.get(order.address)?.values() ?? [])];

    if (outs.length === 0) {
      // Nothing (any more) on this address: e.g. a mempool tx that was dropped. Paid stays paid.
      if (order.status === "seen" || order.status === "underpaid") {
        db.update(orders)
          .set({ status: "awaiting", receivedZat: 0, txid: null, blockHeight: null, blockTime: null, memoPubkeyMatch: null, firstSeenAt: null })
          .where(eq(orders.id, order.id))
          .run();
        ordersUpdated++;
      }
      continue;
    }

    outs.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || b.confirmations - a.confirmations);
    const first = outs[0];
    const receivedZat = outs.reduce((s, t) => s + BigInt(t.amountZat), 0n);
    const firstSeenAt = order.firstSeenAt ?? Math.min(now, ...outs.map((t) => (t.time ? t.time * 1000 : now)));

    const memoKeys = outs.map((t) => parseMemo(memoText(t))).filter((k): k is string => k !== null);
    const memoPubkeyMatch = memoKeys.length ? memoKeys.includes(order.pubkey) : null;

    // #65: settle against the order's price window; a late, uncovered payment is re-quoted once per window.
    const outputs = outs.map((t) => ({
      zat: BigInt(t.amountZat),
      at: t.time ? t.time * 1000 : t.blocktime ? t.blocktime * 1000 : now,
      confirmations: t.confirmations,
    }));
    let quote = { quoteZat: order.quoteZat, quoteRateKzt: order.quoteRateKzt, quoteExpiresAt: order.quoteExpiresAt };
    let status: OrderStatus;
    if (order.status === "paid") {
      status = "paid"; // never downgrade a paid pass
    } else {
      const input = {
        offerType: offer.type,
        createdAt: order.createdAt,
        outputs,
        requiredConfirmations: offer.minConf,
        now,
      };
      let r = settle({ ...input, quoteZat: BigInt(quote.quoteZat), quoteExpiresAt: quote.quoteExpiresAt });
      if (r.requote && canReserveSeat(db, offer, order, now)) {
        const rate = await currentRate();
        if (rate) {
          quote = { quoteZat: Number(quoteZat(order.amountKzt, rate)), quoteRateKzt: rate, quoteExpiresAt: now + QUOTE_TTL_MS };
          // Everything received so far counts against the new quote, as if paid in its window.
          r = settle({ ...input, outputs: outputs.map((o) => ({ ...o, at: Math.min(o.at, now) })), quoteZat: BigInt(quote.quoteZat), quoteExpiresAt: quote.quoteExpiresAt });
        }
      }
      status = r.status;
    }

    const next = {
      status,
      receivedZat: Number(receivedZat),
      txid: first.txid,
      blockHeight: first.blockheight ?? null,
      blockTime: first.blocktime ? first.blocktime * 1000 : null,
      memoPubkeyMatch,
      firstSeenAt,
      paidAt: status === "paid" ? (order.paidAt ?? now) : null,
      ...quote,
    };
    const changed = (Object.keys(next) as (keyof typeof next)[]).some((k) => next[k] !== order[k]);
    if (changed) {
      db.update(orders).set(next).where(eq(orders.id, order.id)).run();
      ordersUpdated++;
    }
  }

  // Outgoing payments (category=send, change excluded). Labels and offer attribution stay untouched.
  let spendsUpserted = 0;
  const seen = new Set<string>();
  for (const t of txs) {
    if (t.category !== "send" || t.change || seen.has(key(t))) continue;
    seen.add(key(t));
    const values = {
      amountZat: Math.abs(t.amountZat),
      blockHeight: t.blockheight ?? null,
      blockTime: t.blocktime ? t.blocktime * 1000 : null,
    };
    db.insert(spends)
      .values({ organizerId, txid: t.txid, outindex: t.outindex, createdAt: now, ...values })
      .onConflictDoUpdate({ target: [spends.txid, spends.outindex], set: values })
      .run();
    spendsUpserted++;
  }

  return { organizerId, ordersUpdated, spendsUpserted };
}

function recordSync(db: DB, organizerId: string, at: number, error: string | null) {
  db.insert(syncState)
    .values({ organizerId, lastSyncAt: at, lastError: error })
    .onConflictDoUpdate({ target: syncState.organizerId, set: { lastSyncAt: at, lastError: error } })
    .run();
}

export async function syncOrganizer(organizerId: string, deps: SyncDeps = {}): Promise<SyncResult> {
  const db = deps.db ?? getDb();
  const now = (deps.now ?? Date.now)();
  const org = db.select().from(organizers).where(eq(organizers.id, organizerId)).get();
  if (!org) throw new Error(`unknown organizer ${organizerId}`);
  try {
    const txs = (await (deps.zecd ?? new Zecd()).listTx(org.zecdWallet, deps.txCount ?? 1000)) as ZTxFull[];
    const res = await applyTransactions(db, org.id, txs, { now, rate: deps.rate ?? (() => getKztPerZec()) });
    recordSync(db, org.id, now, null);
    return res;
  } catch (e) {
    recordSync(db, org.id, now, e instanceof Error ? e.message.slice(0, 500) : String(e));
    throw e;
  }
}

export async function syncAll(deps: SyncDeps = {}): Promise<{ results: SyncResult[]; errors: { organizerId: string; error: string }[] }> {
  const db = deps.db ?? getDb();
  const results: SyncResult[] = [];
  const errors: { organizerId: string; error: string }[] = [];
  for (const { id, ufvk } of db.select({ id: organizers.id, ufvk: organizers.ufvk }).from(organizers).all()) {
    if (!ufvk) continue; // organizer created, wallet not connected yet (#10)
    try {
      results.push(await syncOrganizer(id, { ...deps, db }));
    } catch (e) {
      errors.push({ organizerId: id, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return { results, errors };
}

const inflight = ((globalThis as unknown as { __zpassSync?: Map<string, Promise<unknown>> }).__zpassSync ??= new Map());

/**
 * Lazy sync for request handlers: syncs the organizer only if the last sync is older than maxAgeMs.
 * Concurrent callers share one pass. Never throws (the caller serves what is in the DB).
 */
export async function syncIfStale(organizerId: string, maxAgeMs = 5000, deps: SyncDeps = {}): Promise<void> {
  const db = deps.db ?? getDb();
  const now = (deps.now ?? Date.now)();
  const st = db.select().from(syncState).where(eq(syncState.organizerId, organizerId)).get();
  if (st && now - st.lastSyncAt < maxAgeMs) return;
  let p = inflight.get(organizerId);
  if (!p) {
    p = syncOrganizer(organizerId, { ...deps, db })
      .catch(() => undefined)
      .finally(() => inflight.delete(organizerId));
    inflight.set(organizerId, p);
  }
  await p;
}
