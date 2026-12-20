// ZPass AI (#38) wire format. Pure: safe in the browser and on the server.
// Every AI request is signed by the pass key over a domain-separated message that binds the offer, the pass
// (order), a timestamp, a one-time nonce and the SHA-256 of the canonical request. The server keeps used nonces,
// so a captured request cannot be replayed, and any change to the prompt breaks the signature.
import * as ed from "@noble/ed25519";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, randomBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export const AI_PRODUCTS = ["tutor", "translate"] as const;
export type AiProduct = (typeof AI_PRODUCTS)[number];
export const AI_LANGS = ["en", "ru", "kk"] as const;
export type AiLang = (typeof AI_LANGS)[number];
export const AI_MAX_INPUT = 2000;
/** A signed request is valid this long around the server clock. */
export const AI_CLOCK_SKEW_MS = 2 * 60_000;

export interface AiRequestBody {
  product: AiProduct;
  text: string;
  /** Target language, translation only. */
  target?: AiLang;
}

export interface SignedAiRequest extends AiRequestBody {
  orderId: string;
  ts: number;
  nonce: string;
  sig: string;
}

export function isProduct(v: unknown): v is AiProduct {
  return typeof v === "string" && (AI_PRODUCTS as readonly string[]).includes(v);
}
export function isLang(v: unknown): v is AiLang {
  return typeof v === "string" && (AI_LANGS as readonly string[]).includes(v);
}

/** Canonical JSON (fixed key order) of what the model will see, hashed into the signed message. */
export function canonicalRequest(r: AiRequestBody): string {
  return JSON.stringify({ product: r.product, text: r.text, target: r.product === "translate" ? (r.target ?? null) : null });
}

export function requestHash(r: AiRequestBody): string {
  return bytesToHex(sha256(utf8ToBytes(canonicalRequest(r))));
}

export function aiMessage(offerId: string, orderId: string, ts: number, nonce: string, reqHash: string): Uint8Array {
  return utf8ToBytes(`ZPASS1|ai|${offerId}|${orderId}|${ts}|${nonce}|${reqHash}`);
}

export function newNonce(): string {
  return bytesToHex(randomBytes(16));
}

/** Browser side: sign a request with the pass secret key. */
export async function signAiRequest(
  secretHex: string,
  offerId: string,
  orderId: string,
  body: AiRequestBody,
  opts: { ts?: number; nonce?: string } = {},
): Promise<SignedAiRequest> {
  const ts = opts.ts ?? Date.now();
  const nonce = opts.nonce ?? newNonce();
  const msg = aiMessage(offerId, orderId, ts, nonce, requestHash(body));
  const sig = bytesToHex(await ed.signAsync(msg, hexToBytes(secretHex)));
  return { ...body, orderId, ts, nonce, sig };
}

/** Server side: true if `sig` is the pass key's signature over this exact request. */
export async function verifyAiRequest(pubkeyHex: string, offerId: string, r: SignedAiRequest): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(pubkeyHex) || !/^[0-9a-f]{128}$/.test(r.sig) || !/^[0-9a-f]{32}$/.test(r.nonce)) return false;
  try {
    const msg = aiMessage(offerId, r.orderId, r.ts, r.nonce, requestHash(r));
    return await ed.verifyAsync(hexToBytes(r.sig), msg, hexToBytes(pubkeyHex));
  } catch {
    return false;
  }
}

/** Shape check of an untrusted JSON body. Returns null if anything is off. */
export function parseSignedRequest(v: unknown): SignedAiRequest | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!isProduct(o.product)) return null;
  if (typeof o.text !== "string") return null;
  const text = o.text.trim();
  if (!text || o.text.length > AI_MAX_INPUT) return null;
  if (o.product === "translate" && !isLang(o.target)) return null;
  if (typeof o.orderId !== "string" || !/^[0-9a-f]{32}$/.test(o.orderId)) return null;
  if (typeof o.ts !== "number" || !Number.isSafeInteger(o.ts)) return null;
  if (typeof o.nonce !== "string" || !/^[0-9a-f]{32}$/.test(o.nonce)) return null;
  if (typeof o.sig !== "string" || !/^[0-9a-f]{128}$/.test(o.sig)) return null;
  return {
    product: o.product,
    text: o.text,
    ...(o.product === "translate" ? { target: o.target as AiLang } : {}),
    orderId: o.orderId,
    ts: o.ts,
    nonce: o.nonce,
    sig: o.sig,
  };
}
