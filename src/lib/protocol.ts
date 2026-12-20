// ZPass wire formats: memo, ZIP-321 payment URIs, challenge messages, fingerprints.
// Pure functions only — safe to import from both browser and server.
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export const MEMO_PREFIX = "ZPASS1:";
export const MEMO_MAX_BYTES = 512;
const PUBKEY_HEX = /^[0-9a-f]{64}$/;

/** Separator between the ZPASS1 line and an optional donor message (stream donations, #36). */
export const MEMO_MESSAGE_SEPARATOR = "\n";
/** Bytes left for a donor message: 512 − `ZPASS1:` (7) − 64 hex − separator (1). */
export const MEMO_MESSAGE_MAX_BYTES = MEMO_MAX_BYTES - MEMO_PREFIX.length - 64 - MEMO_MESSAGE_SEPARATOR.length;

/**
 * Memo carried in the shielded payment: `ZPASS1:<ed25519 pubkey hex>` (ZIP-302 text memo), optionally followed by
 * `\n<donor message>` (stream donations). The first line alone is the pass; parsers that read only it keep working.
 */
export function encodeMemo(pubkeyHex: string, message?: string | null): string {
  const pk = pubkeyHex.toLowerCase();
  if (!PUBKEY_HEX.test(pk)) throw new Error("pubkey must be 32 bytes hex");
  if (!message) return MEMO_PREFIX + pk;
  if (utf8ToBytes(message).length > MEMO_MESSAGE_MAX_BYTES) throw new Error("memo message too long");
  return MEMO_PREFIX + pk + MEMO_MESSAGE_SEPARATOR + message;
}

/** Text of a ZIP-302 memo without the zero padding. */
function memoBody(memo: string): string {
  return memo.replace(/\0+$/, "");
}

/** Returns the pubkey from a ZPass memo, or null if the memo is absent or not ours. A trailing message is ignored. */
export function parseMemo(memo: string | null | undefined): string | null {
  if (!memo) return null;
  // Text memos are zero-padded to 512 bytes; trim padding and whitespace.
  const text = memoBody(memo).trim();
  if (!text.startsWith(MEMO_PREFIX)) return null;
  const nl = text.indexOf(MEMO_MESSAGE_SEPARATOR);
  const pk = (nl === -1 ? text : text.slice(0, nl)).slice(MEMO_PREFIX.length).trim().toLowerCase();
  return PUBKEY_HEX.test(pk) ? pk : null;
}

/** The donor message after the ZPASS1 line, or null if there is none (or the memo is not ours). */
export function parseMemoMessage(memo: string | null | undefined): string | null {
  if (!memo || parseMemo(memo) === null) return null;
  const text = memoBody(memo).trim();
  const nl = text.indexOf(MEMO_MESSAGE_SEPARATOR);
  if (nl === -1) return null;
  const msg = text.slice(nl + MEMO_MESSAGE_SEPARATOR.length).trim();
  return msg || null;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlDecode(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("invalid base64url");
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Format zatoshis as a ZIP-321 amount: decimal ZEC, dot separator, ≤ 8 decimals, no trailing zeros. */
export function zatToZec(zat: number | bigint): string {
  const z = BigInt(zat);
  if (z < 0n) throw new Error("negative amount");
  const whole = z / 100_000_000n;
  const frac = (z % 100_000_000n).toString().padStart(8, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

export function zecToZat(zec: string): bigint {
  const m = /^(\d+)(?:\.(\d{1,8}))?$/.exec(zec);
  if (!m) throw new Error(`invalid ZEC amount: ${zec}`);
  return BigInt(m[1]) * 100_000_000n + BigInt((m[2] ?? "").padEnd(8, "0") || "0");
}

/** Transparent addresses (t1/t3/tm/t2) cannot receive memos, so a ZIP-321 URI with a memo to them is invalid. */
export function isTransparent(address: string): boolean {
  return /^t[1-3m]/.test(address) || address.startsWith("tex1");
}

export interface PaymentRequest {
  address: string;
  amountZat: bigint;
  memo?: string;
  message?: string;
}

export function buildZip321(req: PaymentRequest): string {
  if (req.memo !== undefined && isTransparent(req.address)) {
    throw new Error("ZIP-321: memo is not allowed for transparent addresses");
  }
  const params: string[] = [`amount=${zatToZec(req.amountZat)}`];
  if (req.memo !== undefined) {
    const bytes = utf8ToBytes(req.memo);
    if (bytes.length > MEMO_MAX_BYTES) throw new Error("memo exceeds 512 bytes");
    params.push(`memo=${base64UrlEncode(bytes)}`);
  }
  if (req.message) params.push(`message=${encodeURIComponent(req.message)}`);
  return `zcash:${req.address}?${params.join("&")}`;
}

export function parseZip321(uri: string): PaymentRequest {
  const m = /^zcash:([^?]+)(?:\?(.*))?$/.exec(uri);
  if (!m) throw new Error("not a zcash: URI");
  const out: PaymentRequest = { address: m[1], amountZat: 0n };
  for (const kv of (m[2] ?? "").split("&").filter(Boolean)) {
    const [k, v = ""] = kv.split("=");
    if (k === "amount") out.amountZat = zecToZat(v);
    else if (k === "memo") out.memo = new TextDecoder().decode(base64UrlDecode(v));
    else if (k === "message") out.message = decodeURIComponent(v);
  }
  return out;
}

/** Public short id for a pass: first 8 bytes of SHA-256(pubkey), hex. Shown instead of the key itself. */
export function fingerprint(pubkeyHex: string): string {
  return bytesToHex(sha256(hexToBytes(pubkeyHex)).slice(0, 8));
}

export type ChallengePurpose = "checkin" | "access";

/** Domain-separated message the buyer signs to answer a challenge. */
export function challengeMessage(purpose: ChallengePurpose, challengeId: string, offerId: string): Uint8Array {
  return utf8ToBytes(`ZPASS1|${purpose}|${challengeId}|${offerId}`);
}
