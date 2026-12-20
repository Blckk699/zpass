// Telegram bot text formats (#39, #40). Pure functions, unit-tested in parse.test.ts.

/** Request bounds. KZT mirrors fundraiser donations; ZEC is capped low because this is a testnet demo. */
export const MIN_KZT = 100;
export const MAX_KZT = 10_000_000;
export const MIN_ZAT = 1_000n; // 0.00001 ZEC
export const MAX_ZAT = 10n * 100_000_000n; // 10 ZEC
export const MAX_PARTS = 20;
export const MAX_NOTE = 80;

export type ParsedRequest =
  | { ok: true; currency: "kzt"; amountKzt: number; parts: number; note: string }
  | { ok: true; currency: "zec"; amountZat: bigint; parts: number; note: string }
  | { ok: false; error: "empty" | "no_amount" | "bad_amount" | "too_small" | "too_large" | "bad_parts" };

const ZEC_WORDS = new Set(["zec", "taz", "ⓩ"]);
const KZT_WORDS = new Set(["kzt", "₸", "тг", "tg", "тенге", "теңге", "tenge"]);
const FILLER = new Set(["for", "за", "на", "үшін"]);
const SPLIT = /^(?:x|х|×|\/|÷|\*)(\d{1,3})$/i; // x4, ×4, /4, ÷4 (Cyrillic "х" too)
const NUM = /^(\d+(?:[.,]\d+)?)$/;
const NUM_UNIT = /^(\d+(?:[.,]\d+)?)(zec|taz|ⓩ|kzt|₸|тг|tg)$/i;

function zecToZat(s: string): bigint | null {
  const m = /^(\d+)(?:\.(\d{1,8}))?$/.exec(s);
  if (!m) return null;
  return BigInt(m[1]) * 100_000_000n + BigInt((m[2] ?? "").padEnd(8, "0") || "0");
}

/**
 * Parse an inline query or `/request` argument: `5000 for dinner`, `0.01 zec pizza`, `20000 dinner x4`.
 * The amount comes first; a ZEC unit right after it (or glued to it) makes it ZEC, otherwise tenge.
 * A token like `x4` / `/4` / `÷4` anywhere splits the request among that many people.
 */
export function parseRequest(input: string): ParsedRequest {
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return { ok: false, error: "empty" };

  let parts = 1;
  const rest: string[] = [];
  for (const tok of tokens) {
    const m = SPLIT.exec(tok);
    if (m && parts === 1) {
      parts = Number(m[1]);
      if (!Number.isInteger(parts) || parts < 2 || parts > MAX_PARTS) return { ok: false, error: "bad_parts" };
    } else rest.push(tok);
  }
  if (rest.length === 0) return { ok: false, error: "no_amount" };

  let amountText: string;
  let unit: string | undefined;
  let i = 1;
  const glued = NUM_UNIT.exec(rest[0]);
  if (glued) {
    amountText = glued[1];
    unit = glued[2].toLowerCase();
  } else if (NUM.test(rest[0])) {
    amountText = rest[0];
    const next = rest[1]?.toLowerCase();
    if (next && (ZEC_WORDS.has(next) || KZT_WORDS.has(next))) {
      unit = next;
      i = 2;
    }
  } else {
    return { ok: false, error: "no_amount" };
  }

  const noteTokens = rest.slice(i);
  if (noteTokens.length && FILLER.has(noteTokens[0].toLowerCase())) noteTokens.shift();
  const note = noteTokens.join(" ").slice(0, MAX_NOTE).trim();
  const normalized = amountText.replace(",", ".");

  if (unit && ZEC_WORDS.has(unit)) {
    const zat = zecToZat(normalized);
    if (zat === null) return { ok: false, error: "bad_amount" };
    if (zat < MIN_ZAT) return { ok: false, error: "too_small" };
    if (zat > MAX_ZAT) return { ok: false, error: "too_large" };
    return { ok: true, currency: "zec", amountZat: zat, parts, note };
  }
  if (!/^\d+$/.test(normalized)) return { ok: false, error: "bad_amount" }; // tenge are whole
  const kzt = Number(normalized);
  if (kzt < MIN_KZT) return { ok: false, error: "too_small" };
  if (kzt > MAX_KZT) return { ok: false, error: "too_large" };
  return { ok: true, currency: "kzt", amountKzt: kzt, parts, note };
}

export type StartPayload =
  | { kind: "join"; offerId: string }
  | { kind: "link"; code: string }
  | { kind: "none" };

/** Deep-link payloads: `t.me/<bot>?start=j_<offerId>` (join a paid chat), `?start=o_<code>` (link organizer). */
export function parseStartPayload(payload: string | undefined): StartPayload {
  const p = (payload ?? "").trim();
  let m = /^j_([0-9a-f]{32})$/.exec(p);
  if (m) return { kind: "join", offerId: m[1] };
  m = /^o_([0-9a-f]{10})$/.exec(p);
  if (m) return { kind: "link", code: m[1] };
  return { kind: "none" };
}

export interface Command {
  name: string;
  /** Bot username after `@`, lowercased, if the command was addressed (`/link@zpass_bot`). */
  to?: string;
  arg: string;
}

/** `/cmd[@bot] args…` → { name, to, arg }; null if the text is not a command. */
export function parseCommand(text: string | undefined): Command | null {
  const m = /^\/([a-z_]{1,32})(?:@([a-z0-9_]{3,64}))?(?:\s+([\s\S]*))?$/i.exec((text ?? "").trim());
  if (!m) return null;
  return { name: m[1].toLowerCase(), to: m[2]?.toLowerCase(), arg: (m[3] ?? "").trim() };
}

/** Link codes are 10 hex chars (40 bits), single-use, short-lived. */
export function isLinkCode(s: string): boolean {
  return /^[0-9a-f]{10}$/.test(s.trim().toLowerCase());
}

/** Split a total into `parts` shares, rounding up so the shares always cover the total. */
export function shareZat(totalZat: bigint, parts: number): bigint {
  const n = BigInt(parts);
  return (totalZat + n - 1n) / n;
}

/** Share of a tenge total (for display): whole tenge, rounded up. */
export function shareKzt(totalKzt: number, parts: number): number {
  return Math.ceil(totalKzt / parts);
}
