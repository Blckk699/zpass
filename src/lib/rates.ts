// KZT per 1 ZEC (spec §6.4). CoinGecko with a 60 s cache; if it fails, the last known rate;
// if there has never been one, ZPASS_FALLBACK_RATE from env. Server-side only.
// Testnet note: TAZ has no market price, it is valued at the ZEC rate for demo purposes.

export const RATE_TTL_MS = 60_000;
const COINGECKO_URL = "https://api.coingecko.com/api/v3/simple/price?ids=zcash&vs_currencies=kzt";

export type RateSource = "coingecko" | "cache" | "last-known" | "fallback";

export interface Rate {
  kztPerZec: number;
  source: RateSource;
  fetchedAt: number;
}

interface RateState {
  last?: { kztPerZec: number; fetchedAt: number };
  inflight?: Promise<number>;
}

const g = globalThis as unknown as { __zpassRate?: RateState };
const state = (): RateState => (g.__zpassRate ??= {});

export class RateUnavailableError extends Error {
  constructor() {
    super("no ZEC/KZT rate: CoinGecko unreachable and ZPASS_FALLBACK_RATE is not set");
  }
}

export interface RateDeps {
  fetchImpl?: typeof fetch;
  now?: () => number;
  env?: Record<string, string | undefined>;
}

async function fetchCoinGecko(fetchImpl: typeof fetch): Promise<number> {
  const res = await fetchImpl(COINGECKO_URL, {
    headers: { accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
  const body = (await res.json()) as { zcash?: { kzt?: unknown } };
  const rate = Number(body?.zcash?.kzt);
  if (!(rate > 0) || !Number.isFinite(rate)) throw new Error("CoinGecko: bad rate");
  return rate;
}

export async function getRate(deps: RateDeps = {}): Promise<Rate> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = (deps.now ?? Date.now)();
  const env = deps.env ?? process.env;
  const s = state();

  if (s.last && now - s.last.fetchedAt < RATE_TTL_MS) {
    return { kztPerZec: s.last.kztPerZec, source: "cache", fetchedAt: s.last.fetchedAt };
  }
  try {
    s.inflight ??= fetchCoinGecko(fetchImpl).finally(() => (s.inflight = undefined));
    const kztPerZec = await s.inflight;
    s.last = { kztPerZec, fetchedAt: now };
    return { kztPerZec, source: "coingecko", fetchedAt: now };
  } catch {
    if (s.last) return { kztPerZec: s.last.kztPerZec, source: "last-known", fetchedAt: s.last.fetchedAt };
    const fallback = Number(env.ZPASS_FALLBACK_RATE);
    if (fallback > 0 && Number.isFinite(fallback)) return { kztPerZec: fallback, source: "fallback", fetchedAt: now };
    throw new RateUnavailableError();
  }
}

/** Convenience: just the number. */
export async function getKztPerZec(deps?: RateDeps): Promise<number> {
  return (await getRate(deps)).kztPerZec;
}

/** Tests only. */
export function resetRateCache() {
  g.__zpassRate = {};
}
