import { beforeEach, describe, expect, it } from "vitest";
import { getRate, RateUnavailableError, resetRateCache } from "./rates";

const ok = (kzt: number) => (async () => new Response(JSON.stringify({ zcash: { kzt } }))) as unknown as typeof fetch;
const down = (async () => {
  throw new Error("offline");
}) as unknown as typeof fetch;

describe("rates", () => {
  beforeEach(() => resetRateCache());

  it("fetches CoinGecko and caches for 60 s", async () => {
    let calls = 0;
    const f = (async () => {
      calls++;
      return new Response(JSON.stringify({ zcash: { kzt: 150000 } }));
    }) as unknown as typeof fetch;
    expect(await getRate({ fetchImpl: f, now: () => 0 })).toMatchObject({ kztPerZec: 150000, source: "coingecko" });
    expect(await getRate({ fetchImpl: f, now: () => 59_000 })).toMatchObject({ kztPerZec: 150000, source: "cache" });
    expect(calls).toBe(1);
    await getRate({ fetchImpl: ok(160000), now: () => 61_000 });
    expect((await getRate({ fetchImpl: down, now: () => 62_000 })).kztPerZec).toBe(160000);
  });

  it("falls back to the last known rate when CoinGecko fails", async () => {
    await getRate({ fetchImpl: ok(150000), now: () => 0 });
    expect(await getRate({ fetchImpl: down, now: () => 120_000, env: {} })).toMatchObject({
      kztPerZec: 150000,
      source: "last-known",
    });
  });

  it("uses ZPASS_FALLBACK_RATE when there was never a rate", async () => {
    expect(await getRate({ fetchImpl: down, now: () => 0, env: { ZPASS_FALLBACK_RATE: "140000" } })).toMatchObject({
      kztPerZec: 140000,
      source: "fallback",
    });
  });

  it("rejects garbage and throws without any fallback", async () => {
    const bad = (async () => new Response(JSON.stringify({ zcash: { kzt: -1 } }))) as unknown as typeof fetch;
    await expect(getRate({ fetchImpl: bad, now: () => 0, env: {} })).rejects.toBeInstanceOf(RateUnavailableError);
  });
});
