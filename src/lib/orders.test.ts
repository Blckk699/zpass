import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { orders } from "../db/schema";
import { createOrder, loadOrder, OrderError, toPublic } from "./orders";
import { parseZip321, parseMemo } from "./protocol";
import { COURSE, EVENT, FUND, seededDb } from "./orders.fixtures";

const PK = "ab".repeat(32);
let n = 0;
const zecd = { newAddress: async () => `utest1addr${++n}` };
const deps = (db = seededDb()) => ({ db, zecd, rate: async () => 150000, now: () => 1_000_000 });

async function code(p: Promise<unknown>) {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof OrderError ? e.code : String(e);
  }
}

describe("createOrder", () => {
  it("creates an order with a fresh address, 20-min quote and ZIP-321 URI", async () => {
    const d = deps();
    const o = await createOrder({ offerId: EVENT, pubkey: PK.toUpperCase() }, d);
    expect(o.amountKzt).toBe(5000);
    expect(o.quoteZat).toBe(Math.ceil((5000 / 150000) * 1e8));
    expect(o.quoteZec).toBe("0.03333334");
    expect(o.expiresAt).toBe(1_000_000 + 20 * 60 * 1000);
    expect(o.offerTitle).toBe("Meetup");
    const req = parseZip321(o.uri);
    expect(req.address).toBe(o.address);
    expect(req.amountZat).toBe(BigInt(o.quoteZat));
    expect(parseMemo(req.memo)).toBe(PK);
    expect(req.message).toBe("Meetup");

    const pub = toPublic(loadOrder(o.orderId, d.db)!);
    expect(Object.keys(pub).sort()).toEqual(
      ["amountKzt", "blockHeight", "expiresAt", "fingerprint", "id", "memoPubkeyMatch", "offerId", "quoteZat", "receivedZat", "status", "txid"].sort(),
    );
    expect(JSON.stringify(pub)).not.toContain(PK);
    expect(JSON.stringify(pub)).not.toContain(o.address);
    expect(pub.status).toBe("awaiting");
  });

  it("accepts a slug as offerId", async () => {
    const o = await createOrder({ offerId: "co", pubkey: PK }, deps());
    expect(o.amountKzt).toBe(3000);
  });

  it("refuses unknown offers and bad pubkeys", async () => {
    expect(await code(createOrder({ offerId: "nope", pubkey: PK }, deps()))).toBe("unknown_offer");
    expect(await code(createOrder({ offerId: COURSE, pubkey: "xyz" }, deps()))).toBe("bad_pubkey");
    expect(await code(createOrder({ offerId: COURSE, pubkey: PK + "00" }, deps()))).toBe("bad_pubkey");
  });

  it("fundraisers need a donor amount; other offers ignore it", async () => {
    expect(await code(createOrder({ offerId: FUND, pubkey: PK }, deps()))).toBe("bad_amount");
    expect(await code(createOrder({ offerId: FUND, pubkey: PK, amountKzt: 10.5 }, deps()))).toBe("bad_amount");
    expect((await createOrder({ offerId: FUND, pubkey: PK, amountKzt: 2500 }, deps())).amountKzt).toBe(2500);
    expect((await createOrder({ offerId: COURSE, pubkey: PK, amountKzt: 1 }, deps())).amountKzt).toBe(3000);
  });

  it("counts live quotes as reserved seats; an expired quote frees its seat (#65)", async () => {
    const d = deps(seededDb({ capacity: 1 }));
    const a = await createOrder({ offerId: EVENT, pubkey: PK }, d);
    expect(await code(createOrder({ offerId: EVENT, pubkey: "cd".repeat(32) }, d))).toBe("sold_out"); // a holds the only seat
    expect((await createOrder({ offerId: EVENT, pubkey: PK }, d)).orderId).toBe(a.orderId); // #63: same key gets it back
    d.db.update(orders).set({ quoteExpiresAt: 0 }).where(eq(orders.id, a.orderId)).run();
    const b = await createOrder({ offerId: EVENT, pubkey: PK }, d); // a's quote expired
    d.db.update(orders).set({ status: "paid" }).where(eq(orders.id, b.orderId)).run();
    expect(await code(createOrder({ offerId: EVENT, pubkey: "cd".repeat(32) }, d))).toBe("sold_out");
  });

  it("re-checks capacity atomically after the slow wallet call (#65)", async () => {
    const db = seededDb({ capacity: 1 });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let calls = 0;
    const slow = { newAddress: async () => { calls++; if (calls === 1) await gate; return `utest1race${calls}`; } };
    const d = { db, zecd: slow, rate: async () => 150000, now: () => 1_000_000 };
    const first = createOrder({ offerId: EVENT, pubkey: PK }, d); // waits inside newAddress
    await createOrder({ offerId: EVENT, pubkey: PK }, d); // takes the seat meanwhile
    release();
    expect(await code(first)).toBe("sold_out");
  });

  it("refuses transparent addresses and reports rate/wallet outages", async () => {
    const db = seededDb();
    expect(await code(createOrder({ offerId: COURSE, pubkey: PK }, { db, zecd: { newAddress: async () => "tmABC" }, rate: async () => 1 }))).toBe(
      "wallet_unavailable",
    );
    expect(
      await code(createOrder({ offerId: COURSE, pubkey: PK }, { db, zecd, rate: async () => Promise.reject(new Error("x")) })),
    ).toBe("rate_unavailable");
  });
});
