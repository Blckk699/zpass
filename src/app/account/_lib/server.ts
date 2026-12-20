// Account server logic (#37). Server-only. Stores verifiers, the wrapped master key and an opaque vault;
// can decrypt none of them. Every function takes the DB so tests run on an in-memory database.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt, inArray, lt } from "drizzle-orm";
import { getDb, schema, type DB } from "../../../db";
import { newId } from "../../../lib/ids";
import { KDF_VERSION, validateNickname } from "./crypto";
import { accountSessions, accounts } from "./tables";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** A vault holds pass keys and titles only: 256 KiB is thousands of passes. */
export const VAULT_MAX = 256 * 1024;
const SEALED_RE = /^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/;
const KEY_RE = /^[0-9a-f]{64}$/;

export class AccountError extends Error {
  constructor(
    public code:
      | "bad_request"
      | "bad_nickname"
      | "nickname_taken"
      | "bad_login"
      | "bad_recovery"
      | "unauthorized"
      | "conflict"
      | "too_large"
      | "limit_reached",
    public status = 400,
  ) {
    super(code);
  }
}

const sha256hex = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
/** Server-side verifier of a client key given as hex: same as crypto.verifierOf on the bytes. */
const verifierOfHex = (hex: string) => sha256hex(Buffer.from(hex, "hex"));

function sameHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

function key(v: unknown): string {
  if (typeof v !== "string" || !KEY_RE.test(v)) throw new AccountError("bad_request");
  return v;
}

function sealed(v: unknown, max: number): string {
  if (typeof v !== "string") throw new AccountError("bad_request");
  if (v.length > max) throw new AccountError("too_large", 413);
  if (!SEALED_RE.test(v)) throw new AccountError("bad_request");
  return v;
}

function maxAccounts(): number {
  const n = Number(process.env.ZPASS_MAX_ACCOUNTS ?? 10_000);
  return Number.isFinite(n) && n > 0 ? n : 10_000;
}

// ---- sessions ----

export interface Session {
  token: string;
  expiresAt: number;
}

function newSession(db: DB, accountId: string, now: number): Session {
  const token = randomBytes(32).toString("hex");
  const expiresAt = now + SESSION_TTL_MS;
  db.delete(accountSessions).where(lt(accountSessions.expiresAt, now)).run(); // opportunistic cleanup
  db.insert(accountSessions).values({ tokenHash: sha256hex(token), accountId, expiresAt, createdAt: now }).run();
  return { token, expiresAt };
}

export function accountForSession(token: string | undefined | null, opts: { db?: DB; now?: number } = {}) {
  if (!token || !KEY_RE.test(token)) return null;
  const db = opts.db ?? getDb();
  const row = db
    .select({ id: accounts.id, nickname: accounts.nickname, vaultVersion: accounts.vaultVersion, vaultUpdatedAt: accounts.vaultUpdatedAt, createdAt: accounts.createdAt })
    .from(accountSessions)
    .innerJoin(accounts, eq(accounts.id, accountSessions.accountId))
    .where(and(eq(accountSessions.tokenHash, sha256hex(token)), gt(accountSessions.expiresAt, opts.now ?? Date.now())))
    .get();
  return row ?? null;
}

export function endSession(token: string | undefined | null, opts: { db?: DB } = {}): void {
  if (!token || !KEY_RE.test(token)) return;
  (opts.db ?? getDb()).delete(accountSessions).where(eq(accountSessions.tokenHash, sha256hex(token))).run();
}

// ---- create / login / recover / delete ----

export interface Unlock {
  accountId: string;
  nickname: string;
  wrappedMaster: string;
  vault: string | null;
  vaultVersion: number;
  session: Session;
}

export function createAccount(
  input: { nickname?: unknown; authKey?: unknown; recoveryAuth?: unknown; wrappedMaster?: unknown },
  opts: { db?: DB; now?: number } = {},
): Unlock {
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  const nickname = validateNickname(input.nickname);
  if (!nickname) throw new AccountError("bad_nickname");
  const authKey = key(input.authKey);
  const recoveryAuth = key(input.recoveryAuth);
  if (authKey === recoveryAuth) throw new AccountError("bad_request");
  const wrappedMaster = sealed(input.wrappedMaster, 200);

  return db.transaction((tx) => {
    if (tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.nickname, nickname)).get()) throw new AccountError("nickname_taken", 409);
    if ((tx.select({ n: count() }).from(accounts).get()?.n ?? 0) >= maxAccounts()) throw new AccountError("limit_reached", 503);
    const id = newId();
    tx.insert(accounts)
      .values({
        id,
        nickname,
        authVerifier: verifierOfHex(authKey),
        recoveryVerifier: verifierOfHex(recoveryAuth),
        wrappedMaster,
        kdfVersion: KDF_VERSION,
        createdAt: now,
      })
      .run();
    return { accountId: id, nickname, wrappedMaster, vault: null, vaultVersion: 0, session: newSession(tx as unknown as DB, id, now) };
  });
}

// A verifier for nicknames that do not exist, so a miss costs the same compare as a hit.
const DUMMY = sha256hex("zpass/account/no-such-nickname");

export function login(input: { nickname?: unknown; authKey?: unknown }, opts: { db?: DB; now?: number } = {}): Unlock {
  const db = opts.db ?? getDb();
  const nickname = validateNickname(input.nickname);
  const authKey = typeof input.authKey === "string" && KEY_RE.test(input.authKey) ? input.authKey : null;
  const row = nickname ? db.select().from(accounts).where(eq(accounts.nickname, nickname)).get() : undefined;
  const ok = sameHex(row?.authVerifier ?? DUMMY, authKey ? verifierOfHex(authKey) : "00") && !!row && !!authKey;
  if (!ok || !row) throw new AccountError("bad_login", 401);
  return {
    accountId: row.id,
    nickname: row.nickname,
    wrappedMaster: row.wrappedMaster,
    vault: row.vault,
    vaultVersion: row.vaultVersion,
    session: newSession(db, row.id, opts.now ?? Date.now()),
  };
}

/** "Forgot password": the seed proves ownership; the new password re-wraps the same master key. Ends all sessions. */
export function recover(
  input: { nickname?: unknown; recoveryAuth?: unknown; authKey?: unknown; wrappedMaster?: unknown },
  opts: { db?: DB; now?: number } = {},
): Unlock {
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  const nickname = validateNickname(input.nickname);
  const recoveryAuth = typeof input.recoveryAuth === "string" && KEY_RE.test(input.recoveryAuth) ? input.recoveryAuth : null;
  const row = nickname ? db.select().from(accounts).where(eq(accounts.nickname, nickname)).get() : undefined;
  const ok = sameHex(row?.recoveryVerifier ?? DUMMY, recoveryAuth ? verifierOfHex(recoveryAuth) : "00") && !!row && !!recoveryAuth;
  if (!ok || !row) throw new AccountError("bad_recovery", 401);
  const authKey = key(input.authKey);
  if (authKey === recoveryAuth) throw new AccountError("bad_request");
  const wrappedMaster = sealed(input.wrappedMaster, 200);
  return db.transaction((tx) => {
    tx.update(accounts).set({ authVerifier: verifierOfHex(authKey), wrappedMaster, kdfVersion: KDF_VERSION }).where(eq(accounts.id, row.id)).run();
    tx.delete(accountSessions).where(eq(accountSessions.accountId, row.id)).run();
    return {
      accountId: row.id,
      nickname: row.nickname,
      wrappedMaster,
      vault: row.vault,
      vaultVersion: row.vaultVersion,
      session: newSession(tx as unknown as DB, row.id, now),
    };
  });
}

/** Deletes the account, its vault and every session. Needs the password again (auth key), not only the cookie. */
export function deleteAccount(accountId: string, authKeyIn: unknown, opts: { db?: DB } = {}): void {
  const db = opts.db ?? getDb();
  const authKey = typeof authKeyIn === "string" && KEY_RE.test(authKeyIn) ? authKeyIn : null;
  const row = db.select({ v: accounts.authVerifier }).from(accounts).where(eq(accounts.id, accountId)).get();
  if (!row || !authKey || !sameHex(row.v, verifierOfHex(authKey))) throw new AccountError("bad_login", 401);
  db.transaction((tx) => {
    tx.delete(accountSessions).where(eq(accountSessions.accountId, accountId)).run();
    tx.delete(accounts).where(eq(accounts.id, accountId)).run();
  });
}

// ---- vault ----

export function getVault(accountId: string, opts: { db?: DB } = {}) {
  const db = opts.db ?? getDb();
  const row = db.select({ vault: accounts.vault, version: accounts.vaultVersion }).from(accounts).where(eq(accounts.id, accountId)).get();
  if (!row) throw new AccountError("unauthorized", 401);
  return row;
}

/** Optimistic write: only if the stored version is still `baseVersion`; otherwise 409 and the client merges again. */
export function putVault(accountId: string, vaultIn: unknown, baseVersion: unknown, opts: { db?: DB; now?: number } = {}): { version: number } {
  const db = opts.db ?? getDb();
  const vault = sealed(vaultIn, VAULT_MAX);
  if (typeof baseVersion !== "number" || !Number.isSafeInteger(baseVersion) || baseVersion < 0) throw new AccountError("bad_request");
  const r = db
    .update(accounts)
    .set({ vault, vaultVersion: baseVersion + 1, vaultUpdatedAt: opts.now ?? Date.now() })
    .where(and(eq(accounts.id, accountId), eq(accounts.vaultVersion, baseVersion)))
    .run();
  if (r.changes !== 1) throw new AccountError("conflict", 409);
  return { version: baseVersion + 1 };
}

// ---- history ----

export const HISTORY_MAX = 200;

export interface HistoryRow {
  orderId: string;
  status: string;
  amountKzt: number;
  quoteZat: number;
  receivedZat: number;
  createdAt: number;
  paidAt: number | null;
  offer: { title: string; type: string; slug: string; startsAt: number | null; validityDays: number | null };
  checkedInAt: number | null;
}

/**
 * Public order facts for the ids the browser already holds (order ids are bearer capabilities, as on /p and /pay).
 * Reads the DB only: no wallet sync per order, so a page of history is one query.
 */
export function history(orderIdsIn: unknown, opts: { db?: DB } = {}): HistoryRow[] {
  if (!Array.isArray(orderIdsIn)) throw new AccountError("bad_request");
  const ids = [...new Set(orderIdsIn.filter((x): x is string => typeof x === "string" && /^[0-9a-f]{32}$/.test(x)))].slice(0, HISTORY_MAX);
  if (!ids.length) return [];
  const db = opts.db ?? getDb();
  const { orders, offers, checkins } = schema;
  const rows = db
    .select({
      orderId: orders.id,
      status: orders.status,
      amountKzt: orders.amountKzt,
      quoteZat: orders.quoteZat,
      receivedZat: orders.receivedZat,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      blockTime: orders.blockTime,
      title: offers.title,
      type: offers.type,
      slug: offers.slug,
      startsAt: offers.startsAt,
      validityDays: offers.validityDays,
      checkedInAt: checkins.checkedAt,
    })
    .from(orders)
    .innerJoin(offers, eq(offers.id, orders.offerId))
    .leftJoin(checkins, eq(checkins.orderId, orders.id))
    .where(inArray(orders.id, ids))
    .all();
  return rows.map((r) => ({
    orderId: r.orderId,
    status: r.status,
    amountKzt: r.amountKzt,
    quoteZat: r.quoteZat,
    receivedZat: r.receivedZat,
    createdAt: r.createdAt,
    paidAt: r.paidAt ?? r.blockTime ?? null,
    offer: { title: r.title, type: r.type, slug: r.slug, startsAt: r.startsAt, validityDays: r.validityDays },
    checkedInAt: r.checkedInAt ?? null,
  }));
}
