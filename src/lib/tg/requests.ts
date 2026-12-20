// Telegram bot storage, part 2: payment requests and group split (#40). Server-only.
// Non-custodial: every share is a fresh address of the requester's OWN watch-only wallet (their UFVK in zecd).
// The bot and ZPass never hold funds or keys; "paid" comes from the same watch-only listing as orders.
import { createHash } from "node:crypto";
import { and, eq, gt, inArray, isNotNull, isNull, lt, ne, or } from "drizzle-orm";
import { schema, type DB } from "../../db";
import { newId, newSecret } from "../ids";
import { getState, setState } from "./access";
import { evaluatePayment, quoteZat } from "../payment";
import { buildZip321, zatToZec } from "../protocol";
import type { Zecd, ZTx } from "../zecd";
import { shareKzt, shareZat, type ParsedRequest } from "./parse";
import type { TgSlotStatus } from "../../db/schema";

/** A claimed but unpaid share goes back to the pool after this long (the payer closed the page). */
export const CLAIM_TTL_MS = 30 * 60_000;
/** Inline queries fire on every keystroke: the same text within this window reuses the same request. */
export const REUSE_WINDOW_MS = 10 * 60_000;

type Request = typeof schema.tgRequests.$inferSelect;
type Slot = typeof schema.tgRequestSlots.$inferSelect;
type Ok = Extract<ParsedRequest, { ok: true }>;

function sameParams(r: Request, p: Ok): boolean {
  if (r.parts !== p.parts || r.note !== p.note || r.currency !== p.currency) return false;
  return p.currency === "kzt" ? r.amountKzt === p.amountKzt : BigInt(r.amountZat ?? -1) === p.amountZat;
}

/** Create a request with `parts` open shares, or reuse an identical untouched one made in the last few minutes. */
export function createRequest(
  db: DB,
  input: { organizerId: string; tgUserId: string; parsed: Ok },
  now = Date.now(),
): { id: string; reused: boolean } {
  const { parsed } = input;
  const recent = db
    .select()
    .from(schema.tgRequests)
    .where(and(eq(schema.tgRequests.tgUserId, input.tgUserId), gt(schema.tgRequests.createdAt, now - REUSE_WINDOW_MS)))
    .all();
  for (const r of recent) {
    if (!sameParams(r, parsed)) continue;
    const touched = db
      .select()
      .from(schema.tgRequestSlots)
      .where(and(eq(schema.tgRequestSlots.requestId, r.id), isNotNull(schema.tgRequestSlots.claimedAt)))
      .get();
    if (!touched) return { id: r.id, reused: true };
  }
  const id = newId();
  db.transaction((tx) => {
    tx.insert(schema.tgRequests)
      .values({
        id,
        organizerId: input.organizerId,
        tgUserId: input.tgUserId,
        currency: parsed.currency,
        amountKzt: parsed.currency === "kzt" ? parsed.amountKzt : null,
        amountZat: parsed.currency === "zec" ? Number(parsed.amountZat) : null,
        note: parsed.note,
        parts: parsed.parts,
        createdAt: now,
      })
      .run();
    for (let idx = 0; idx < parsed.parts; idx++) tx.insert(schema.tgRequestSlots).values({ requestId: id, idx, status: "open" }).run();
  });
  return { id, reused: false };
}

/** Short public id of a share: 4 bytes of SHA-256 of its address. Rows are shown by this, never by names. */
export function slotShortId(address: string | null, requestId: string, idx: number): string {
  return createHash("sha256")
    .update(address ?? `${requestId}:${idx}`)
    .digest("hex")
    .slice(0, 8);
}

/**
 * Which share a payer gets. Pure. The share this browser claimed before (if not paid), else the first open
 * share, else the oldest abandoned claim (unpaid, nothing received, claimed > CLAIM_TTL_MS ago). null = all taken.
 */
export function pickSlot(
  slots: Pick<Slot, "idx" | "status" | "claimedAt" | "receivedZat">[],
  now: number,
  preferIdx?: number,
): number | null {
  if (preferIdx !== undefined) {
    const s = slots.find((x) => x.idx === preferIdx);
    if (s && s.status !== "paid") return s.idx;
  }
  const open = slots.filter((s) => s.status === "open").sort((a, b) => a.idx - b.idx);
  if (open.length) return open[0].idx;
  const stale = slots
    .filter((s) => s.status === "awaiting" && s.receivedZat === 0 && s.claimedAt !== null && now - s.claimedAt > CLAIM_TTL_MS)
    .sort((a, b) => a.claimedAt! - b.claimedAt!);
  return stale.length ? stale[0].idx : null;
}

export interface SlotPublic {
  idx: number;
  shortId: string;
  status: TgSlotStatus;
}

export interface RequestView {
  id: string;
  requester: string; // organizer profile name (public, chosen by the organizer)
  currency: "kzt" | "zec";
  amountKzt: number | null;
  amountZec: string | null;
  note: string;
  parts: number;
  shareKzt: number | null;
  shareZec: string | null;
  paid: number;
  slots: SlotPublic[];
}

export function loadRequest(db: DB, id: string) {
  if (!/^[0-9a-f]{32}$/.test(id)) return null;
  const row = db
    .select({ r: schema.tgRequests, name: schema.organizers.profileName, wallet: schema.organizers.zecdWallet })
    .from(schema.tgRequests)
    .innerJoin(schema.organizers, eq(schema.organizers.id, schema.tgRequests.organizerId))
    .where(eq(schema.tgRequests.id, id))
    .get();
  if (!row) return null;
  const slots = db
    .select()
    .from(schema.tgRequestSlots)
    .where(eq(schema.tgRequestSlots.requestId, id))
    .orderBy(schema.tgRequestSlots.idx)
    .all();
  return { request: row.r, requester: row.name, wallet: row.wallet, slots };
}

/** Public view of a request: amounts and shares by short id. No addresses, no Telegram ids. */
export function getRequestView(db: DB, id: string): RequestView | null {
  const rec = loadRequest(db, id);
  if (!rec) return null;
  const { request: r, slots } = rec;
  return {
    id: r.id,
    requester: rec.requester,
    currency: r.currency,
    amountKzt: r.amountKzt,
    amountZec: r.amountZat !== null ? zatToZec(r.amountZat) : null,
    note: r.note,
    parts: r.parts,
    shareKzt: r.amountKzt !== null ? shareKzt(r.amountKzt, r.parts) : null,
    shareZec: r.amountZat !== null ? zatToZec(shareZat(BigInt(r.amountZat), r.parts)) : null,
    paid: slots.filter((s) => s.status === "paid").length,
    slots: slots.map((s) => ({ idx: s.idx, shortId: slotShortId(s.address, r.id, s.idx), status: s.status })),
  };
}

export interface ClaimedSlot {
  /** #66: proves this browser claimed the share; send it back with `prefer` to get the same share again. */
  claimToken: string;
  idx: number;
  shortId: string;
  status: TgSlotStatus;
  quoteZat: number;
  quoteZec: string;
  uri: string;
}

export type ClaimResult =
  | { ok: true; slot: ClaimedSlot }
  | { ok: false; error: "unknown" | "full" | "wallet_unavailable" | "rate_unavailable" };

export interface ClaimDeps {
  zecd: Pick<Zecd, "newAddress">;
  rate: () => Promise<number>;
  now?: number;
}

function slotUri(address: string, zat: number, note: string): string {
  return buildZip321({ address, amountZat: BigInt(zat), message: note || "ZPass" });
}

const claimKey = (id: string, idx: number) => `claim:${id}:${idx}`;
const tokenHash = (t: string) => createHash("sha256").update(t).digest("hex");

/**
 * Give the payer a share: allocate its address (requester's wallet) and quote on first claim.
 * #66: a new claim is taken atomically (only an open or abandoned share changes hands, so two payers never get the
 * same one) and comes with a claim token for this browser. Asking for a specific share again (`prefer`) needs that
 * token: someone else with the request link cannot pull another payer's address or keep their share alive.
 */
export async function claimSlot(
  db: DB,
  id: string,
  prefer: { idx: number; token: string } | undefined,
  deps: ClaimDeps,
): Promise<ClaimResult> {
  const now = deps.now ?? Date.now();
  const rec = loadRequest(db, id);
  if (!rec) return { ok: false, error: "unknown" };
  const T = schema.tgRequestSlots;
  let idx: number | null = null;
  let token: string | null = null;
  if (prefer && typeof prefer.token === "string" && /^[0-9a-f]{64}$/.test(prefer.token)) {
    const own = rec.slots.find((s) => s.idx === prefer.idx);
    if (own && own.status !== "paid" && getState(db, claimKey(id, prefer.idx))?.value === tokenHash(prefer.token)) {
      idx = own.idx;
      token = prefer.token;
      if (own.status === "open" || own.status === "awaiting") {
        db.update(T).set({ status: "awaiting", claimedAt: now }).where(and(eq(T.requestId, id), eq(T.idx, idx))).run();
      }
    }
  }
  if (idx === null) {
    let slots = rec.slots;
    for (let attempt = 0; attempt <= slots.length && idx === null; attempt++) {
      const cand = pickSlot(slots, now);
      if (cand === null) break;
      const taken = db
        .update(T)
        .set({ status: "awaiting", claimedAt: now })
        .where(
          and(
            eq(T.requestId, id),
            eq(T.idx, cand),
            or(eq(T.status, "open"), and(eq(T.status, "awaiting"), eq(T.receivedZat, 0), lt(T.claimedAt, now - CLAIM_TTL_MS))),
          ),
        )
        .run();
      if (taken.changes === 1) idx = cand;
      else slots = loadRequest(db, id)!.slots; // someone else took it: look again
    }
    if (idx === null) return { ok: false, error: "full" };
    token = newSecret();
    setState(db, claimKey(id, idx), tokenHash(token), now);
  }
  const before = db.select().from(T).where(and(eq(T.requestId, id), eq(T.idx, idx))).get()!;
  const r = rec.request;
  const where = and(eq(schema.tgRequestSlots.requestId, id), eq(schema.tgRequestSlots.idx, idx));

  if (!before.address || before.quoteZat === null) {
    let quote: number;
    let rateKzt: number | null = null;
    if (r.currency === "zec") quote = Number(shareZat(BigInt(r.amountZat!), r.parts));
    else {
      try {
        rateKzt = await deps.rate();
      } catch {
        return { ok: false, error: "rate_unavailable" };
      }
      quote = Number(quoteZat(shareKzt(r.amountKzt!, r.parts), rateKzt));
    }
    let address: string;
    try {
      address = await deps.zecd.newAddress(rec.wallet);
    } catch {
      return { ok: false, error: "wallet_unavailable" };
    }
    if (!address || /^t/.test(address)) return { ok: false, error: "wallet_unavailable" };
    db.update(schema.tgRequestSlots)
      .set({ address, quoteZat: quote, rateKzt })
      .where(and(where, isNull(schema.tgRequestSlots.address)))
      .run();
  }
  const slot = db.select().from(schema.tgRequestSlots).where(where).get()!;
  return {
    ok: true,
    slot: {
      claimToken: token!,
      idx,
      shortId: slotShortId(slot.address, id, idx),
      status: slot.status,
      quoteZat: slot.quoteZat!,
      quoteZec: zatToZec(slot.quoteZat!),
      uri: slotUri(slot.address!, slot.quoteZat!, r.note),
    },
  };
}

/** Apply one watch-only listing of an organizer wallet to that organizer's request shares. Returns shares changed. */
export function applySlotTxs(db: DB, organizerId: string, txs: ZTx[], now = Date.now()): number {
  const byAddress = new Map<string, Map<string, ZTx>>();
  for (const t of txs) {
    if (t.category !== "receive" || t.change || !t.address || !(t.amountZat > 0)) continue;
    let m = byAddress.get(t.address);
    if (!m) byAddress.set(t.address, (m = new Map()));
    m.set(`${t.txid}:${t.outindex}`, t);
  }
  const reqIds = db
    .select({ id: schema.tgRequests.id })
    .from(schema.tgRequests)
    .where(eq(schema.tgRequests.organizerId, organizerId))
    .all()
    .map((r) => r.id);
  if (!reqIds.length) return 0;
  const slots = db
    .select()
    .from(schema.tgRequestSlots)
    .where(
      and(
        inArray(schema.tgRequestSlots.requestId, reqIds),
        isNotNull(schema.tgRequestSlots.address),
        ne(schema.tgRequestSlots.status, "paid"),
      ),
    )
    .all();
  let changed = 0;
  for (const s of slots) {
    const outs = [...(byAddress.get(s.address!)?.values() ?? [])];
    if (!outs.length) continue;
    const received = outs.reduce((a, t) => a + BigInt(t.amountZat), 0n);
    const st = evaluatePayment({
      offerType: "event",
      quoteZat: BigInt(s.quoteZat ?? 0),
      quoteExpiresAt: Number.MAX_SAFE_INTEGER,
      receivedZat: received,
      minConfirmations: Math.min(...outs.map((t) => t.confirmations)),
      requiredConfirmations: 1,
      paidAt: now,
    });
    // Underpaid stays "seen": money arrived, but not enough yet.
    const status: TgSlotStatus = st === "paid" ? "paid" : st === "awaiting" ? s.status : "seen";
    if (status === s.status && Number(received) === s.receivedZat) continue;
    db.update(schema.tgRequestSlots)
      .set({ status, receivedZat: Number(received), paidAt: status === "paid" ? now : null })
      .where(and(eq(schema.tgRequestSlots.requestId, s.requestId), eq(schema.tgRequestSlots.idx, s.idx)))
      .run();
    changed++;
  }
  return changed;
}

/** Organizers that have shares waiting for money (the bot syncs only these). */
export function organizersWithOpenShares(db: DB): string[] {
  return db
    .selectDistinct({ id: schema.tgRequests.organizerId })
    .from(schema.tgRequestSlots)
    .innerJoin(schema.tgRequests, eq(schema.tgRequests.id, schema.tgRequestSlots.requestId))
    .where(and(isNotNull(schema.tgRequestSlots.address), ne(schema.tgRequestSlots.status, "paid")))
    .all()
    .map((r) => r.id);
}

export async function syncShares(db: DB, organizerId: string, zecd: Pick<Zecd, "listTx">, now = Date.now()): Promise<number> {
  const org = db.select().from(schema.organizers).where(eq(schema.organizers.id, organizerId)).get();
  if (!org) return 0;
  const txs = await zecd.listTx(org.zecdWallet, 1000);
  return applySlotTxs(db, organizerId, txs, now);
}

const lastSync = ((globalThis as unknown as { __zpassTgSync?: Map<string, number> }).__zpassTgSync ??= new Map());

/** Lazy sync for the request page: at most once per `maxAgeMs` per organizer. Never throws. */
export async function syncSharesIfStale(db: DB, organizerId: string, zecd: Pick<Zecd, "listTx">, maxAgeMs = 5000) {
  const now = Date.now();
  if (now - (lastSync.get(organizerId) ?? 0) < maxAgeMs) return;
  lastSync.set(organizerId, now);
  await syncShares(db, organizerId, zecd, now).catch(() => undefined);
}

/** Paid shares the requester has not been told about yet. */
export function pendingPaidNotices(db: DB) {
  return db
    .select({ slot: schema.tgRequestSlots, request: schema.tgRequests })
    .from(schema.tgRequestSlots)
    .innerJoin(schema.tgRequests, eq(schema.tgRequests.id, schema.tgRequestSlots.requestId))
    .where(and(eq(schema.tgRequestSlots.status, "paid"), isNull(schema.tgRequestSlots.notifiedAt)))
    .all();
}

export function markNotified(db: DB, requestId: string, idx: number, now = Date.now()) {
  db.update(schema.tgRequestSlots)
    .set({ notifiedAt: now })
    .where(and(eq(schema.tgRequestSlots.requestId, requestId), eq(schema.tgRequestSlots.idx, idx)))
    .run();
}

export function paidCountOf(db: DB, requestId: string): number {
  return db
    .select()
    .from(schema.tgRequestSlots)
    .where(and(eq(schema.tgRequestSlots.requestId, requestId), eq(schema.tgRequestSlots.status, "paid")))
    .all().length;
}
