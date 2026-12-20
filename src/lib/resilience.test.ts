// #63: order bounds, cleanup, sync scope, body caps, zecd timeout and streamed uploads.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { accessSessions, challenges, membershipEntries, offers, orders, tgJoins, tgRequests, tgRequestSlots } from "../db/schema";
import { cleanup, SHORT_LIVED_RETENTION_MS, TG_REQUEST_RETENTION_MS, UNPAID_ORDER_RETENTION_MS } from "./cleanup";
import { createOrder, MAX_OPEN_ORDERS_PER_KEY, OrderError } from "./orders";
import { COURSE, EVENT, FUND, ORG, seededDb } from "./orders.fixtures";
import { applyTransactions } from "./sync";
import { BodyTooLarge, readJsonBody } from "./body";
import { Zecd, ZecdError } from "./zecd";
import { receiveUpload, sweepOrphanFiles, takeUpload, UPLOAD_TTL_MS, usedBytes } from "../app/course/_lib/upload";

const PK = "ab".repeat(32);
const T0 = 1_000_000_000_000;

let n = 0; // addresses are unique across the file
function deps(db = seededDb(), now = T0) {
  return { db, zecd: { newAddress: async () => `utest1addr${++n}` }, rate: async () => 150000, now: () => now };
}

async function code(p: Promise<unknown>) {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof OrderError ? e.code : String(e);
  }
}

describe("open orders per offer and key", () => {
  it("a repeat of the same order reuses it: no new address, no new row", async () => {
    const d = deps();
    const a = await createOrder({ offerId: COURSE, pubkey: PK }, d);
    const b = await createOrder({ offerId: COURSE, pubkey: PK }, d);
    expect(b.orderId).toBe(a.orderId);
    expect(b.address).toBe(a.address);
    expect(b.uri).toBe(a.uri);
    expect(d.db.select().from(orders).all()).toHaveLength(1);
  });

  it("caps distinct open orders per key and offer", async () => {
    const d = deps();
    for (let i = 0; i < MAX_OPEN_ORDERS_PER_KEY; i++) await createOrder({ offerId: FUND, pubkey: PK, amountKzt: 1000 + i }, d);
    expect(await code(createOrder({ offerId: FUND, pubkey: PK, amountKzt: 5000 }, d))).toBe("too_many_orders");
    // Another key or another offer is not affected.
    expect(await code(createOrder({ offerId: FUND, pubkey: "cd".repeat(32), amountKzt: 5000 }, d))).toBe("ok");
    expect(await code(createOrder({ offerId: COURSE, pubkey: PK }, d))).toBe("ok");
  });

  it("an expired quote no longer counts and is not reused", async () => {
    const db = seededDb();
    const first = await createOrder({ offerId: COURSE, pubkey: PK }, deps(db, T0));
    const later = await createOrder({ offerId: COURSE, pubkey: PK }, deps(db, T0 + 21 * 60_000));
    expect(later.orderId).not.toBe(first.orderId);
  });
});

describe("cleanup", () => {
  function order(db: ReturnType<typeof seededDb>, id: string, patch: Partial<typeof orders.$inferInsert> = {}) {
    db.insert(orders)
      .values({
        id,
        offerId: COURSE,
        pubkey: PK,
        address: `utest1${id}`,
        quoteZat: 1,
        quoteRateKzt: 1,
        quoteExpiresAt: T0,
        amountKzt: 3000,
        status: "awaiting",
        createdAt: T0,
        ...patch,
      })
      .run();
  }

  it("removes only stale unpaid orders that never received anything", () => {
    const db = seededDb();
    order(db, "a".repeat(32)); // stale, nothing received → removed
    order(db, "b".repeat(32), { status: "paid", receivedZat: 1, txid: "t" });
    order(db, "c".repeat(32), { status: "underpaid", receivedZat: 1, txid: "t2", firstSeenAt: T0 });
    order(db, "d".repeat(32), { createdAt: T0 + UNPAID_ORDER_RETENTION_MS }); // too young
    order(db, "e".repeat(32)); // stale but has a (dead) access session → kept
    db.insert(accessSessions).values({ token: "tok", orderId: "e".repeat(32), expiresAt: T0 + 2 * UNPAID_ORDER_RETENTION_MS }).run();

    const r = cleanup(db, T0 + UNPAID_ORDER_RETENTION_MS + 1);
    expect(r.orders).toBe(1);
    expect(db.select({ id: orders.id }).from(orders).all().map((o) => o.id[0]).sort()).toEqual(["b", "c", "d", "e"]);
  });

  it("removes old challenges except those in a membership entry log, and expired sessions", () => {
    const db = seededDb();
    const ch = (id: string, expiresAt: number) =>
      db.insert(challenges).values({ id, offerId: EVENT, purpose: "checkin", expiresAt, createdAt: 0 }).run();
    ch("x1", T0);
    ch("x2", T0);
    ch("x3", T0 + SHORT_LIVED_RETENTION_MS * 2);
    db.insert(membershipEntries).values({ challengeId: "x2", offerId: EVENT, pubkey: PK, checkedAt: T0 }).run();
    order(db, "f".repeat(32), { status: "paid", receivedZat: 1, txid: "t" });
    db.insert(accessSessions).values({ token: "old", orderId: "f".repeat(32), expiresAt: T0 }).run();
    db.insert(accessSessions).values({ token: "live", orderId: "f".repeat(32), expiresAt: T0 + SHORT_LIVED_RETENTION_MS * 3 }).run();

    const r = cleanup(db, T0 + SHORT_LIVED_RETENTION_MS + 1);
    expect(r.challenges).toBe(1);
    expect(db.select({ id: challenges.id }).from(challenges).all().map((c) => c.id).sort()).toEqual(["x2", "x3"]);
    expect(db.select({ t: accessSessions.token }).from(accessSessions).all()).toEqual([{ t: "live" }]);
  });

  it("removes stale Telegram joins and requests nobody paid, keeps paid ones", () => {
    const db = seededDb();
    db.insert(tgJoins).values({ id: "j1", offerId: EVENT, tgUserId: "1", expiresAt: T0, createdAt: T0 }).run();
    const req = (id: string, createdAt: number) =>
      db.insert(tgRequests).values({ id, organizerId: ORG, tgUserId: "1", currency: "kzt", amountKzt: 1000, parts: 2, createdAt }).run();
    req("dead", T0);
    req("paid", T0);
    req("young", T0 + TG_REQUEST_RETENTION_MS);
    db.insert(tgRequestSlots)
      .values([
        { requestId: "dead", idx: 0, status: "awaiting", address: "utest1d0" },
        { requestId: "dead", idx: 1 },
        { requestId: "paid", idx: 0, status: "paid", receivedZat: 5, address: "utest1p0" },
        { requestId: "paid", idx: 1 },
      ])
      .run();

    const r = cleanup(db, T0 + TG_REQUEST_RETENTION_MS + 1);
    expect(r.tgJoins).toBe(1);
    expect(r.tgRequests).toBe(1);
    expect(db.select({ id: tgRequests.id }).from(tgRequests).all().map((x) => x.id).sort()).toEqual(["paid", "young"]);
    expect(db.select().from(tgRequestSlots).where(eq(tgRequestSlots.requestId, "dead")).all()).toHaveLength(0);
  });
});

describe("sync scope", () => {
  it("skips finished orders (paid and mined), still reads a paid one waiting for its block", async () => {
    const db = seededDb();
    db.update(offers).set({ minConf: 0 }).where(eq(offers.id, FUND)).run();
    const base = { pubkey: PK, quoteZat: 100, quoteRateKzt: 1, quoteExpiresAt: T0 + 1e9, amountKzt: 1000, createdAt: T0 };
    db.insert(orders)
      .values([
        { id: "1".repeat(32), offerId: FUND, address: "utest1mined", status: "paid", receivedZat: 100, txid: "t1", blockHeight: 10, paidAt: T0, ...base },
        { id: "2".repeat(32), offerId: FUND, address: "utest1mempool", status: "paid", receivedZat: 100, txid: "t2", paidAt: T0, ...base },
      ])
      .run();
    const tx = (address: string, txid: string) => ({ txid, category: "receive" as const, amountZat: 100, address, outindex: 0, confirmations: 3, blockheight: 20, time: T0 / 1000 });
    await applyTransactions(db, ORG, [tx("utest1mined", "t1"), tx("utest1mempool", "t2")], { now: T0, rate: async () => 1 });
    const rows = Object.fromEntries(db.select().from(orders).all().map((o) => [o.address, o.blockHeight]));
    expect(rows["utest1mined"]).toBe(10); // not touched any more
    expect(rows["utest1mempool"]).toBe(20); // picked up its block
  });
});

describe("JSON body cap", () => {
  const post = (body: string | ReadableStream, headers: Record<string, string> = {}) =>
    new Request("http://x/", { method: "POST", body, headers, duplex: "half" } as RequestInit);

  it("parses small bodies", async () => {
    expect(await readJsonBody(post('{"a":1}'))).toEqual({ a: 1 });
  });

  it("refuses a large declared length without reading", async () => {
    await expect(readJsonBody(post("{}", { "content-length": String(1 << 20) }))).rejects.toBeInstanceOf(BodyTooLarge);
  });

  it("stops a streamed body with no length once it passes the cap", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled++;
        c.enqueue(new Uint8Array(16 * 1024).fill(32));
        if (pulled > 1000) c.close();
      },
    });
    await expect(readJsonBody(post(stream), 64 * 1024)).rejects.toBeInstanceOf(BodyTooLarge);
    expect(pulled).toBeLessThan(10);
  });
});

describe("zecd timeout", () => {
  it("fails with a ZecdError instead of hanging", async () => {
    const hang = ((_u: string, init: RequestInit) =>
      new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason)))) as unknown as typeof fetch;
    const z = new Zecd({ url: "http://zecd", user: "u", password: "p", timeoutMs: 30 }, hang);
    const t0 = Date.now();
    const err = await z.listTx("w").catch((e) => e);
    expect(err).toBeInstanceOf(ZecdError);
    expect(err.message).toContain("timeout");
    expect(Date.now() - t0).toBeLessThan(2000);
  });

  it("reports an unreachable node as a ZecdError", async () => {
    const down = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    await expect(new Zecd({ url: "http://zecd", user: "u", password: "p" }, down).blockCount()).rejects.toBeInstanceOf(ZecdError);
  });
});

describe("streamed course uploads", () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "zpass-up-"));
  const stream = (chunks: number[]) =>
    new ReadableStream<Uint8Array>({
      start(c) {
        for (const n of chunks) c.enqueue(new Uint8Array(n).fill(7));
        c.close();
      },
    });

  it("writes the file, then lets only its organizer claim it once", async () => {
    const dir = tmp();
    const db = seededDb();
    const r = await receiveUpload(stream([1000, 500]), { organizerId: ORG, fileName: "a.pdf", declaredSize: 1500 }, { db, dir, now: T0 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(fs.statSync(path.join(dir, r.uploadId)).size).toBe(1500);
    expect(usedBytes(ORG, { db, dir, now: T0 })).toBe(1500);
    expect(takeUpload(r.uploadId, "someone-else", T0)).toBeNull();
    expect(takeUpload(r.uploadId, ORG, T0)).toEqual({ storedName: r.uploadId, originalName: "a.pdf" });
    expect(takeUpload(r.uploadId, ORG, T0)).toBeNull();
  });

  it("enforces the quota on the real byte count, even when Content-Length lies", async () => {
    const dir = tmp();
    const db = seededDb();
    const r = await receiveUpload(stream([600, 600]), { organizerId: ORG, fileName: "b", declaredSize: 10 }, { db, dir, now: T0, quotaBytes: 1000 });
    expect(r).toEqual({ ok: false, error: "quota_exceeded" });
    expect(fs.readdirSync(dir)).toEqual([]); // partial file removed
    const big = await receiveUpload(stream([1]), { organizerId: ORG, fileName: "c", declaredSize: 2000 }, { db, dir, now: T0, quotaBytes: 1000 });
    expect(big).toEqual({ ok: false, error: "quota_exceeded" });
  });

  it("sweeps files no course points to once they are old", async () => {
    const dir = tmp();
    const db = seededDb();
    const keep = "1".repeat(32);
    const orphan = "2".repeat(32);
    const fresh = "3".repeat(32);
    for (const n of [keep, orphan, fresh]) fs.writeFileSync(path.join(dir, n), "x");
    fs.writeFileSync(path.join(dir, "README"), "not ours");
    const old = new Date(Date.now() - UPLOAD_TTL_MS - 60_000);
    for (const n of [keep, orphan, "README"]) fs.utimesSync(path.join(dir, n), old, old);
    db.update(offers).set({ contentKind: "file", contentFilePath: keep }).where(eq(offers.id, COURSE)).run();

    expect(sweepOrphanFiles({ db, dir })).toBe(1);
    expect(fs.readdirSync(dir).sort()).toEqual([keep, fresh, "README"].sort());
  });
});
