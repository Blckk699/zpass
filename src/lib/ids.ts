// Random identifiers and secrets (server or browser; both have WebCrypto).
import { bytesToHex } from "@noble/hashes/utils.js";

export function randomHex(bytes = 16): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return bytesToHex(b);
}

/** Public ids (orders, offers): 128-bit, URL-safe. */
export const newId = () => randomHex(16);
/** Secrets (checker tokens, admin tokens, session tokens, challenge nonces): 256-bit. */
export const newSecret = () => randomHex(32);

export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "offer"}-${randomHex(3)}`;
}
