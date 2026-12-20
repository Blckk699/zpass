// Telegram bot storage, part 1: bot state, link codes, organizer ↔ Telegram account, offer ↔ chat,
// join challenges and pass bindings (#39). Server-only. Every function takes the DB so tests use :memory:.
import { createHash } from "node:crypto";
import { and, eq, gt, isNull, like } from "drizzle-orm";
import { schema, type DB } from "../../db";
import { randomHex, newSecret } from "../ids";
import { fingerprint } from "../protocol";
import { verifyTgJoin } from "./sign";
import { passValidity } from "../membership";
import type { TgCodeKind } from "../../db/schema";

export const LINK_CODE_TTL_MS = 15 * 60_000;
export const JOIN_TTL_MS = 15 * 60_000;
/** Invite links the bot creates are single-use and expire after this long. */
export const INVITE_TTL_MS = 15 * 60_000;

// ---- bot state (username, heartbeat) ----

export function setState(db: DB, key: string, value: string, now = Date.now()) {
  db.insert(schema.tgState)
    .values({ key, value, updatedAt: now })
    .onConflictDoUpdate({ target: schema.tgState.key, set: { value, updatedAt: now } })
    .run();
}

export function getState(db: DB, key: string): { value: string; updatedAt: number } | null {
  return db.select().from(schema.tgState).where(eq(schema.tgState.key, key)).get() ?? null;
}

/** Bot username (without @) as last reported by the bot process via getMe, or null if the bot never ran. */
export function botUsername(db: DB): string | null {
  return getState(db, "username")?.value ?? null;
}

// ---- one-time link codes ----

export function createLinkCode(
  db: DB,
  input: { organizerId: string; kind: TgCodeKind; offerId?: string | null },
  now = Date.now(),
): { code: string; expiresAt: number } {
  const code = randomHex(5);
  const expiresAt = now + LINK_CODE_TTL_MS;
  db.insert(schema.tgLinkCodes)
    .values({ code, kind: input.kind, organizerId: input.organizerId, offerId: input.offerId ?? null, expiresAt, createdAt: now })
    .run();
  return { code, expiresAt };
}

/** A live, unused code of this kind, without using it up. */
export function peekLinkCode(db: DB, code: string, kind: TgCodeKind, now = Date.now()) {
  return (
    db
      .select()
      .from(schema.tgLinkCodes)
      .where(
        and(
          eq(schema.tgLinkCodes.code, code.trim().toLowerCase()),
          eq(schema.tgLinkCodes.kind, kind),
          isNull(schema.tgLinkCodes.usedAt),
          gt(schema.tgLinkCodes.expiresAt, now),
        ),
      )
      .get() ?? null
  );
}

/** Use a code exactly once. Returns the code row, or null if unknown, expired, used, or of another kind. */
export function consumeLinkCode(db: DB, code: string, kind: TgCodeKind, now = Date.now()) {
  const row = peekLinkCode(db, code, kind, now);
  if (!row) return null;
  const res = db
    .update(schema.tgLinkCodes)
    .set({ usedAt: now })
    .where(and(eq(schema.tgLinkCodes.code, row.code), isNull(schema.tgLinkCodes.usedAt)))
    .run();
  return res.changes === 1 ? row : null;
}

// ---- organizer ↔ Telegram account (#40) ----

export function linkOrganizerUser(db: DB, tgUserId: string, organizerId: string, now = Date.now()) {
  db.insert(schema.tgOrganizerUsers)
    .values({ tgUserId, organizerId, linkedAt: now })
    .onConflictDoUpdate({ target: schema.tgOrganizerUsers.tgUserId, set: { organizerId, linkedAt: now } })
    .run();
}

export function organizerForTgUser(db: DB, tgUserId: string) {
  const row = db
    .select({ org: schema.organizers })
    .from(schema.tgOrganizerUsers)
    .innerJoin(schema.organizers, eq(schema.organizers.id, schema.tgOrganizerUsers.organizerId))
    .where(eq(schema.tgOrganizerUsers.tgUserId, tgUserId))
    .get();
  return row?.org ?? null;
}

export function tgUsersOfOrganizer(db: DB, organizerId: string): number {
  return db.select().from(schema.tgOrganizerUsers).where(eq(schema.tgOrganizerUsers.organizerId, organizerId)).all().length;
}

export function unlinkOrganizerUsers(db: DB, organizerId: string) {
  db.delete(schema.tgOrganizerUsers).where(eq(schema.tgOrganizerUsers.organizerId, organizerId)).run();
}

// ---- offer ↔ chat (#39) ----

export function linkChat(db: DB, offerId: string, chatId: string, chatTitle: string | null, now = Date.now()) {
  db.insert(schema.tgChats)
    .values({ offerId, chatId, chatTitle, linkedAt: now })
    .onConflictDoUpdate({ target: schema.tgChats.offerId, set: { chatId, chatTitle, linkedAt: now } })
    .run();
}

export function unlinkChat(db: DB, offerId: string) {
  db.delete(schema.tgChats).where(eq(schema.tgChats.offerId, offerId)).run();
}

export function chatForOffer(db: DB, offerId: string) {
  return db.select().from(schema.tgChats).where(eq(schema.tgChats.offerId, offerId)).get() ?? null;
}

export function offersForChat(db: DB, chatId: string): string[] {
  return db
    .select({ offerId: schema.tgChats.offerId })
    .from(schema.tgChats)
    .where(eq(schema.tgChats.chatId, chatId))
    .all()
    .map((r) => r.offerId);
}

// ---- join challenges and bindings (#39) ----

export type CreateJoinResult =
  | { ok: true; id: string; offer: { id: string; title: string; slug: string }; chatTitle: string | null }
  | { ok: false; error: "unknown_offer" | "not_linked" };

export function createJoin(db: DB, offerId: string, tgUserId: string, now = Date.now()): CreateJoinResult {
  const offer = db.select().from(schema.offers).where(eq(schema.offers.id, offerId)).get();
  if (!offer) return { ok: false, error: "unknown_offer" };
  const chat = chatForOffer(db, offerId);
  if (!chat) return { ok: false, error: "not_linked" };
  const id = newSecret();
  db.insert(schema.tgJoins).values({ id, offerId, tgUserId, status: "open", expiresAt: now + JOIN_TTL_MS, createdAt: now }).run();
  return { ok: true, id, offer: { id: offer.id, title: offer.title, slug: offer.slug }, chatTitle: chat.chatTitle };
}

/**
 * #66: a short check code for a join challenge. The bot shows it in the chat of the account that asked; the page shows
 * it too. Someone who received a join link from another person will not find this code in their own chat.
 */
export function joinCode(id: string): string {
  const h = createHash("sha256").update(`zpass/tg/join/${id}`).digest();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(h.subarray(0, 4), (b) => alphabet[b % alphabet.length]).join("");
}

export interface JoinView {
  id: string;
  /** #66: shown on the page and in the bot chat of the account that will get access. */
  code: string;
  offerId: string;
  offerTitle: string;
  offerSlug: string;
  chatTitle: string | null;
  status: "open" | "ok" | "rejected" | "expired";
  rejectReason: string | null;
}

/** What /tg/join/<id> renders. No Telegram ids, no order data. */
export function getJoinView(db: DB, id: string, now = Date.now()): JoinView | null {
  if (!/^[0-9a-f]{64}$/.test(id)) return null;
  const row = db
    .select({ j: schema.tgJoins, title: schema.offers.title, slug: schema.offers.slug })
    .from(schema.tgJoins)
    .innerJoin(schema.offers, eq(schema.offers.id, schema.tgJoins.offerId))
    .where(eq(schema.tgJoins.id, id))
    .get();
  if (!row) return null;
  const chat = chatForOffer(db, row.j.offerId);
  const expired = row.j.status === "open" && row.j.expiresAt <= now;
  return {
    id: row.j.id,
    code: joinCode(row.j.id),
    offerId: row.j.offerId,
    offerTitle: row.title,
    offerSlug: row.slug,
    chatTitle: chat?.chatTitle ?? null,
    status: expired ? "expired" : row.j.status,
    rejectReason: expired ? "expired" : row.j.rejectReason,
  };
}

export type JoinRejectReason =
  | "not_paid"
  | "bound_elsewhere"
  | "bad_signature"
  | "wrong_offer"
  | "expired"
  | "unknown_order"
  | "membership_expired";
export type RespondJoinResult = { ok: true; fingerprint: string } | { ok: false; reason: JoinRejectReason };

/**
 * Answer a join challenge with a pass. Signature first (async), then one transaction: the challenge is answered
 * once, the order must be a paid pass of this offer, and the pass binds to this Telegram account (one pass = one
 * account; the same account may ask again, e.g. after leaving the chat). Returns null if the challenge is unknown.
 */
export async function respondJoin(
  db: DB,
  id: string,
  input: { orderId: string; pubkey: string; sig: string; rebind?: boolean },
  now = Date.now(),
): Promise<RespondJoinResult | null> {
  const pre = db.select().from(schema.tgJoins).where(eq(schema.tgJoins.id, id)).get();
  if (!pre) return null;
  const pubkey = input.pubkey.toLowerCase();
  const sigOk =
    /^[0-9a-f]{64}$/.test(pubkey) &&
    /^[0-9a-f]{128}$/i.test(input.sig) &&
    (await verifyTgJoin(pubkey, input.sig.toLowerCase(), pre.id, pre.offerId));

  return db.transaction((tx): RespondJoinResult => {
    const j = tx.select().from(schema.tgJoins).where(eq(schema.tgJoins.id, id)).get()!;
    if (j.status !== "open") return { ok: false, reason: "expired" };
    const reject = (reason: JoinRejectReason): RespondJoinResult => {
      tx.update(schema.tgJoins)
        .set({ status: reason === "expired" ? "expired" : "rejected", rejectReason: reason })
        .where(eq(schema.tgJoins.id, id))
        .run();
      return { ok: false, reason };
    };
    if (j.expiresAt <= now) return reject("expired");
    const order = tx.select().from(schema.orders).where(eq(schema.orders.id, input.orderId)).get();
    if (!order) return reject("unknown_order");
    if (order.offerId !== j.offerId) return reject("wrong_offer");
    if (order.status !== "paid") return reject("not_paid");
    if (order.pubkey !== pubkey || !sigOk) return reject("bad_signature");
    // #66: a membership pass opens the chat only while it is valid.
    const offer = tx.select({ validityDays: schema.offers.validityDays }).from(schema.offers).where(eq(schema.offers.id, j.offerId)).get();
    if (offer?.validityDays) {
      const v = passValidity(j.offerId, order.pubkey, offer.validityDays, tx as unknown as DB);
      if (!(v.validUntil != null && v.validUntil > now)) return reject("membership_expired");
    }

    const fp = fingerprint(order.pubkey);
    const bound = tx.select().from(schema.tgPassBindings).where(eq(schema.tgPassBindings.passFingerprint, fp)).get();
    if (bound && bound.tgUserId !== j.tgUserId) {
      // #66: the pass holder (proved by the signature) may move the pass to the account that opened this link.
      // Without an explicit request it stays refused; when moved, the old account is removed from the chat.
      if (!input.rebind) {
        tx.update(schema.tgJoins).set({ rejectReason: "bound_elsewhere" }).where(eq(schema.tgJoins.id, id)).run();
        return { ok: false, reason: "bound_elsewhere" };
      }
      tx.update(schema.tgPassBindings).set({ tgUserId: j.tgUserId, boundAt: now }).where(eq(schema.tgPassBindings.passFingerprint, fp)).run();
      setState(tx as unknown as DB, `kick:${bound.offerId}:${bound.tgUserId}`, "rebind", now);
    }
    // Moving a pass back to an account must not remove that account later.
    if (getState(tx as unknown as DB, `kick:${j.offerId}:${j.tgUserId}`)?.value === "rebind") setState(tx as unknown as DB, `kick:${j.offerId}:${j.tgUserId}`, "cancelled", now);
    if (!bound) {
      tx.insert(schema.tgPassBindings).values({ passFingerprint: fp, offerId: j.offerId, tgUserId: j.tgUserId, boundAt: now }).run();
    }
    tx.update(schema.tgJoins).set({ status: "ok", rejectReason: null, orderId: order.id }).where(eq(schema.tgJoins.id, id)).run();
    return { ok: true, fingerprint: fp };
  });
}

/** Admitted joins whose invite has not been sent yet, with the chat to invite to. */
export function pendingInvites(db: DB) {
  return db
    .select({
      id: schema.tgJoins.id,
      tgUserId: schema.tgJoins.tgUserId,
      offerId: schema.tgJoins.offerId,
      chatId: schema.tgChats.chatId,
      chatTitle: schema.tgChats.chatTitle,
    })
    .from(schema.tgJoins)
    .innerJoin(schema.tgChats, eq(schema.tgChats.offerId, schema.tgJoins.offerId))
    .where(and(eq(schema.tgJoins.status, "ok"), isNull(schema.tgJoins.inviteSentAt)))
    .all();
}

export function markInviteSent(db: DB, id: string, now = Date.now()) {
  db.update(schema.tgJoins).set({ inviteSentAt: now }).where(eq(schema.tgJoins.id, id)).run();
}

/** The paid pubkey behind a binding (the binding stores only the fingerprint). */
function bindingPubkey(db: DB, offerId: string, fp: string): string | null {
  const rows = db
    .select({ pubkey: schema.orders.pubkey })
    .from(schema.orders)
    .where(and(eq(schema.orders.offerId, offerId), eq(schema.orders.status, "paid")))
    .all();
  return rows.find((r) => fingerprint(r.pubkey) === fp)?.pubkey ?? null;
}

/** #66: valid until (ms) for a bound pass, Infinity for one-off passes, null if it is not (or no longer) valid. */
function bindingValidUntil(db: DB, b: { offerId: string; passFingerprint: string }, now: number): number | null {
  const offer = db.select({ validityDays: schema.offers.validityDays }).from(schema.offers).where(eq(schema.offers.id, b.offerId)).get();
  if (!offer) return null;
  if (!offer.validityDays) return Infinity;
  const pubkey = bindingPubkey(db, b.offerId, b.passFingerprint);
  if (!pubkey) return null;
  const v = passValidity(b.offerId, pubkey, offer.validityDays, db);
  return v.validUntil != null && v.validUntil > now ? v.validUntil : null;
}

/**
 * True if this Telegram account holds a bound, still valid pass for one of the offers linked to this chat
 * (#66: an expired membership no longer counts).
 */
export function hasBindingForChat(db: DB, chatId: string, tgUserId: string, now = Date.now()): boolean {
  const rows = db
    .select({ fp: schema.tgPassBindings.passFingerprint, offerId: schema.tgPassBindings.offerId })
    .from(schema.tgPassBindings)
    .innerJoin(schema.tgChats, eq(schema.tgChats.offerId, schema.tgPassBindings.offerId))
    .where(and(eq(schema.tgChats.chatId, chatId), eq(schema.tgPassBindings.tgUserId, tgUserId)))
    .all();
  return rows.some((r) => bindingValidUntil(db, { offerId: r.offerId, passFingerprint: r.fp }, now) !== null);
}

/** #66: an invite for this account and offer that is still fresh: no second link while one is outstanding. */
export function hasFreshInvite(db: DB, tgUserId: string, offerId: string, exceptJoinId: string, now = Date.now()): boolean {
  return !!db
    .select({ id: schema.tgJoins.id })
    .from(schema.tgJoins)
    .where(
      and(
        eq(schema.tgJoins.tgUserId, tgUserId),
        eq(schema.tgJoins.offerId, offerId),
        gt(schema.tgJoins.inviteSentAt, now - INVITE_TTL_MS),
      ),
    )
    .all()
    .find((r) => r.id !== exceptJoinId);
}

export interface Removal {
  chatId: string;
  tgUserId: string;
  /** tg_state key to set once removed, so the same removal is not repeated. */
  doneKey: string;
  doneValue: string;
}

/**
 * #66: members to remove from linked chats: accounts whose membership pass expired (once per expiry) and accounts a
 * pass was moved away from. The bot removes them (ban + unban) and marks them done.
 */
export function pendingRemovals(db: DB, now = Date.now()): Removal[] {
  const out: Removal[] = [];
  const bindings = db
    .select({ fp: schema.tgPassBindings.passFingerprint, offerId: schema.tgPassBindings.offerId, tgUserId: schema.tgPassBindings.tgUserId, chatId: schema.tgChats.chatId, days: schema.offers.validityDays })
    .from(schema.tgPassBindings)
    .innerJoin(schema.tgChats, eq(schema.tgChats.offerId, schema.tgPassBindings.offerId))
    .innerJoin(schema.offers, eq(schema.offers.id, schema.tgPassBindings.offerId))
    .all();
  for (const b of bindings) {
    if (!b.days) continue;
    if (bindingValidUntil(db, { offerId: b.offerId, passFingerprint: b.fp }, now) !== null) continue;
    // Keyed by the last payment count, so a renewal followed by a new expiry removes the member again.
    const pubkey = bindingPubkey(db, b.offerId, b.fp);
    const payments = pubkey ? passValidity(b.offerId, pubkey, b.days, db).payments : 0;
    const doneKey = `expired:${b.fp}:${b.tgUserId}`;
    if (getState(db, doneKey)?.value === String(payments)) continue;
    out.push({ chatId: b.chatId, tgUserId: b.tgUserId, doneKey, doneValue: String(payments) });
  }
  const moved = db.select().from(schema.tgState).where(like(schema.tgState.key, "kick:%")).all();
  for (const m of moved) {
    if (m.value !== "rebind") continue;
    const [, offerId, tgUserId] = m.key.split(":");
    const chat = chatForOffer(db, offerId);
    if (chat) out.push({ chatId: chat.chatId, tgUserId, doneKey: m.key, doneValue: "done" });
  }
  return out;
}

/** Number of passes bound to Telegram accounts for an offer (dashboard figure). */
export function bindingCount(db: DB, offerId: string): number {
  return db.select().from(schema.tgPassBindings).where(eq(schema.tgPassBindings.offerId, offerId)).all().length;
}
