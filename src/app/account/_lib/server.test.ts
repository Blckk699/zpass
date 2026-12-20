import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { openDb, schema, type DB } from "../../../db";
import { ACCOUNT_MIGRATION_SQL, accountSessions, accounts } from "./tables";
import {
  AccountError,
  SESSION_TTL_MS,
  VAULT_MAX,
  accountForSession,
  createAccount,
  deleteAccount,
  endSession,
  getVault,
  history,
  login,
  putVault,
  recover,
} from "./server";

const T0 = 1_800_000_000_000;
let db: DB;
const k = (c: string) => c.repeat(64);
const SEALED = "v1.AAAAAAAAAAAAAAAA.Zm9v";

function create(nick = "aidar", over: Record<string, unknown> = {}) {
  return createAccount({ nickname: nick, authKey: k("a"), recoveryAuth: k("b"), wrappedMaster: SEALED, ...over }, { db, now: T0 });
}

function code(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    if (e instanceof AccountError) return e.code;
    throw e;
  }
  return undefined;
}

beforeEach(() => {
  db = openDb(":memory:");
  for (const stmt of ACCOUNT_MIGRATION_SQL.split("--> statement-breakpoint")) db.run(sql.raw(stmt));
});

describe("create and login", () => {
  it("stores only verifiers, never the keys", () => {
    const u = create("Aidar");
    const row = db.select().from(accounts).get()!;
    expect(row.nickname).toBe("aidar");
    expect(JSON.stringify(row)).not.toContain(k("a"));
    expect(JSON.stringify(row)).not.toContain(k("b"));
    expect(row.authVerifier).toMatch(/^[0-9a-f]{64}$/);
    expect(u.session.token).toMatch(/^[0-9a-f]{64}$/);
    const s = db.select().from(accountSessions).get()!;
    expect(s.tokenHash).not.toBe(u.session.token);
    expect(s.expiresAt).toBe(T0 + SESSION_TTL_MS);
  });
  it("refuses taken nicknames (case-insensitive) and bad input", () => {
    create("aidar");
    expect(code(() => create("AIDAR"))).toBe("nickname_taken");
    expect(code(() => create("a b"))).toBe("bad_nickname");
    expect(code(() => create("ok-nick", { authKey: "zz" }))).toBe("bad_request");
    expect(code(() => create("ok-nick", { recoveryAuth: k("a") }))).toBe("bad_request");
    expect(code(() => create("ok-nick", { wrappedMaster: "plain" }))).toBe("bad_request");
  });
  it("logs in with the right key only and gives the same error for unknown nicknames", () => {
    create("aidar");
    const u = login({ nickname: "Aidar", authKey: k("a") }, { db, now: T0 });
    expect(u.wrappedMaster).toBe(SEALED);
    expect(code(() => login({ nickname: "aidar", authKey: k("c") }, { db }))).toBe("bad_login");
    expect(code(() => login({ nickname: "nobody", authKey: k("a") }, { db }))).toBe("bad_login");
    expect(code(() => login({ nickname: "aidar", authKey: 5 }, { db }))).toBe("bad_login");
  });
});

describe("sessions", () => {
  it("resolve until expiry or logout", () => {
    const u = create();
    expect(accountForSession(u.session.token, { db, now: T0 + 1 })?.nickname).toBe("aidar");
    expect(accountForSession(u.session.token, { db, now: T0 + SESSION_TTL_MS + 1 })).toBeNull();
    expect(accountForSession("not-a-token", { db })).toBeNull();
    endSession(u.session.token, { db });
    expect(accountForSession(u.session.token, { db, now: T0 + 1 })).toBeNull();
  });
});

describe("recover", () => {
  it("needs the seed key, replaces the password and ends other sessions", () => {
    const first = create();
    expect(code(() => recover({ nickname: "aidar", recoveryAuth: k("a"), authKey: k("d"), wrappedMaster: SEALED }, { db }))).toBe("bad_recovery");
    const r = recover({ nickname: "aidar", recoveryAuth: k("b"), authKey: k("d"), wrappedMaster: "v1.BBBBBBBBBBBBBBBB.YmFy" }, { db, now: T0 + 5 });
    expect(r.wrappedMaster).toBe("v1.BBBBBBBBBBBBBBBB.YmFy");
    expect(accountForSession(first.session.token, { db, now: T0 + 6 })).toBeNull();
    expect(accountForSession(r.session.token, { db, now: T0 + 6 })).not.toBeNull();
    expect(code(() => login({ nickname: "aidar", authKey: k("a") }, { db }))).toBe("bad_login");
    expect(login({ nickname: "aidar", authKey: k("d") }, { db }).accountId).toBe(first.accountId);
  });
});

describe("vault", () => {
  it("writes only on the expected version", () => {
    const u = create();
    expect(getVault(u.accountId, { db })).toEqual({ vault: null, version: 0 });
    expect(putVault(u.accountId, SEALED, 0, { db })).toEqual({ version: 1 });
    expect(code(() => putVault(u.accountId, SEALED, 0, { db }))).toBe("conflict");
    expect(putVault(u.accountId, "v1.CCCCCCCCCCCCCCCC.eA", 1, { db })).toEqual({ version: 2 });
    expect(getVault(u.accountId, { db }).vault).toBe("v1.CCCCCCCCCCCCCCCC.eA");
  });
  it("rejects plaintext and oversized vaults", () => {
    const u = create();
    expect(code(() => putVault(u.accountId, '{"passes":[]}', 0, { db }))).toBe("bad_request");
    expect(code(() => putVault(u.accountId, `v1.AAAAAAAAAAAAAAAA.${"a".repeat(VAULT_MAX)}`, 0, { db }))).toBe("too_large");
    expect(code(() => putVault(u.accountId, SEALED, -1, { db }))).toBe("bad_request");
  });
});

describe("delete", () => {
  it("needs the auth key and removes sessions", () => {
    const u = create();
    expect(code(() => deleteAccount(u.accountId, k("c"), { db }))).toBe("bad_login");
    deleteAccount(u.accountId, k("a"), { db });
    expect(db.select().from(accounts).all()).toHaveLength(0);
    expect(db.select().from(accountSessions).all()).toHaveLength(0);
  });
});

describe("history", () => {
  it("returns facts for known ids only, with check-ins", () => {
    db.insert(schema.organizers).values({ id: "org", profileName: "Org", ufvk: "u", birthday: 1, zecdWallet: "w", createdAt: T0 }).run();
    db.insert(schema.offers).values({ id: "ev", organizerId: "org", type: "event", slug: "ev", title: "Meetup", priceKzt: 1000, startsAt: T0 + 10, createdAt: T0 }).run();
    const order = (id: string, status: "paid" | "awaiting") =>
      db.insert(schema.orders)
        .values({ id, offerId: "ev", pubkey: "p".repeat(64), address: `utest1${id}`, quoteZat: 5, quoteRateKzt: 1, quoteExpiresAt: T0, amountKzt: 1000, status, receivedZat: status === "paid" ? 5 : 0, blockTime: status === "paid" ? T0 + 1 : null, createdAt: T0 })
        .run();
    order("a".repeat(32), "paid");
    order("b".repeat(32), "awaiting");
    db.insert(schema.checkins).values({ orderId: "a".repeat(32), checkedAt: T0 + 20 }).run();
    const rows = history(["a".repeat(32), "b".repeat(32), "c".repeat(32), "not-hex", 7], { db });
    expect(rows).toHaveLength(2);
    const paid = rows.find((r) => r.orderId === "a".repeat(32))!;
    expect(paid).toMatchObject({ status: "paid", paidAt: T0 + 1, checkedInAt: T0 + 20, offer: { title: "Meetup", type: "event" } });
    expect(JSON.stringify(rows)).not.toContain("utest1");
    expect(JSON.stringify(rows)).not.toContain("p".repeat(64));
    expect(code(() => history("x", { db }))).toBe("bad_request");
  });
});
