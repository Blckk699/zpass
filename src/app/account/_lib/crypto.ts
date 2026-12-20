// Account crypto (#37). Pure and isomorphic: runs in the browser (where all secrets live) and in tests.
// The server never sees the seed, the password, the master key or any pass key: only verifiers (hashes of
// high-entropy derived keys), the master key wrapped with a password-derived key, and the encrypted vault.
//
//   seed (BIP-39, 128-bit entropy) ──HKDF──► master key ──HKDF──► vault key (AES-256-GCM over the pass list)
//                                   └─HKDF──► recovery auth   (server keeps SHA-256 of it: "forgot password")
//   password ──Argon2id(salt from nickname)──► ──HKDF──► auth key (server keeps SHA-256 of it: login)
//                                                └─HKDF──► wrap key (server keeps AES-GCM(wrap key, master key))
import { argon2idAsync } from "@noble/hashes/argon2.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, randomBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { base64UrlDecode, base64UrlEncode } from "../../../lib/protocol";
import { WORDLIST } from "./wordlist";

// ---- nickname ----

export const NICK_MIN = 3;
export const NICK_MAX = 32;
const NICK_RE = /^[a-z0-9][a-z0-9._-]*$/;

/** Lowercase and trim. Nicknames are case-insensitive. */
export function normalizeNickname(input: string): string {
  return input.trim().toLowerCase();
}

export function validateNickname(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const n = normalizeNickname(input);
  if (n.length < NICK_MIN || n.length > NICK_MAX || !NICK_RE.test(n)) return null;
  return n;
}

// ---- password ----

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 256;

/** A rough, honest strength label. Length beats symbols; four or more words is a passphrase. */
export function passwordStrength(pw: string): "short" | "weak" | "ok" | "strong" {
  if (pw.length < PASSWORD_MIN) return "short";
  const words = pw.trim().split(/[\s\-_.]+/).filter((w) => w.length >= 3).length;
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length >= 20 || words >= 4) return "strong";
  if (pw.length >= 14 && classes >= 2) return "ok";
  return "weak";
}

// ---- BIP-39 seed phrase (12 words = 128 bits + 4-bit checksum) ----

export const SEED_WORDS = 12;
const ENTROPY_BYTES = 16;

export function newEntropy(): Uint8Array {
  return randomBytes(ENTROPY_BYTES);
}

function bitsOf(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join("");
}

export function entropyToMnemonic(entropy: Uint8Array): string[] {
  if (entropy.length !== ENTROPY_BYTES) throw new Error("entropy must be 16 bytes");
  const bits = bitsOf(entropy) + bitsOf(sha256(entropy)).slice(0, (ENTROPY_BYTES * 8) / 32);
  const words: string[] = [];
  for (let i = 0; i < bits.length; i += 11) words.push(WORDLIST[parseInt(bits.slice(i, i + 11), 2)]);
  return words;
}

/** Splits user input into words: any whitespace, case-insensitive, NFKD like BIP-39. */
export function splitMnemonic(input: string): string[] {
  return input.normalize("NFKD").toLowerCase().trim().split(/\s+/).filter(Boolean);
}

export type MnemonicError = "count" | "word" | "checksum";

export function mnemonicToEntropy(words: string[]): { ok: true; entropy: Uint8Array } | { ok: false; error: MnemonicError; index?: number } {
  if (words.length !== SEED_WORDS) return { ok: false, error: "count" };
  let bits = "";
  for (let i = 0; i < words.length; i++) {
    const idx = WORDLIST.indexOf(words[i]);
    if (idx < 0) return { ok: false, error: "word", index: i };
    bits += idx.toString(2).padStart(11, "0");
  }
  const entropy = new Uint8Array(ENTROPY_BYTES);
  for (let i = 0; i < ENTROPY_BYTES; i++) entropy[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  const check = bitsOf(sha256(entropy)).slice(0, (ENTROPY_BYTES * 8) / 32);
  if (bits.slice(ENTROPY_BYTES * 8) !== check) return { ok: false, error: "checksum" };
  return { ok: true, entropy };
}

// ---- key derivation ----

/** Argon2id cost (v1). ≈0.5 s in Node, ~1–2 s in a desktop browser, more on phones. Kept per account as kdfVersion. */
export const KDF_V1 = { m: 64 * 1024, t: 3, p: 1 } as const;
export const KDF_VERSION = 1;

const te = (s: string) => utf8ToBytes(s);
const derive = (ikm: Uint8Array, info: string, len = 32) => hkdf(sha256, ikm, te("zpass/account/v1"), te(info), len);

/**
 * Salt for the password KDF: fixed per nickname, so login needs no extra request and leaks no "does this nickname
 * exist". Nicknames are unique, so salts are unique per account.
 */
export function passwordSalt(nickname: string): Uint8Array {
  return sha256(te(`zpass/account/v1/salt/${normalizeNickname(nickname)}`));
}

export interface PasswordKeys {
  /** Sent at login; the server stores only SHA-256 of it. */
  authKey: Uint8Array;
  /** Never leaves the browser: unwraps the master key. */
  wrapKey: Uint8Array;
}

export async function derivePasswordKeys(
  password: string,
  nickname: string,
  cost: { m: number; t: number; p: number } = KDF_V1,
  onProgress?: (p: number) => void,
): Promise<PasswordKeys> {
  const stretched = await argon2idAsync(te(password.normalize("NFKC")), passwordSalt(nickname), {
    ...cost,
    dkLen: 32,
    asyncTick: 10,
    ...(onProgress ? { onProgress } : {}),
  });
  return { authKey: derive(stretched, "auth"), wrapKey: derive(stretched, "wrap") };
}

export interface SeedKeys {
  master: Uint8Array;
  /** Proves knowledge of the seed for "forgot password"; the server stores only SHA-256 of it. */
  recoveryAuth: Uint8Array;
}

export function deriveSeedKeys(entropy: Uint8Array): SeedKeys {
  return { master: derive(entropy, "master"), recoveryAuth: derive(entropy, "recovery-auth") };
}

export function vaultKeyBytes(master: Uint8Array): Uint8Array {
  return derive(master, "vault");
}

/** What the server stores for an auth or recovery key: hex SHA-256. The keys are 256-bit, so no salt is needed. */
export function verifierOf(key: Uint8Array): string {
  return bytesToHex(sha256(key));
}

// ---- AES-256-GCM (WebCrypto) ----

const PREFIX = "v1";

async function aesKey(key: Uint8Array | CryptoKey, usage: KeyUsage[]): Promise<CryptoKey> {
  if (!(key instanceof Uint8Array)) return key;
  return crypto.subtle.importKey("raw", key as BufferSource, "AES-GCM", false, usage);
}

/** Non-extractable AES key for the vault, safe to keep in IndexedDB (the raw bytes cannot be read back). */
export function importVaultKey(raw: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", raw as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function seal(key: Uint8Array | CryptoKey, plaintext: Uint8Array, aad: string): Promise<string> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource, additionalData: te(aad) as BufferSource },
    await aesKey(key, ["encrypt"]),
    plaintext as BufferSource,
  );
  return `${PREFIX}.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(ct))}`;
}

/** Throws on a wrong key, tampering or a different AAD. */
export async function open(key: Uint8Array | CryptoKey, sealed: string, aad: string): Promise<Uint8Array> {
  const [v, ivB, ctB] = sealed.split(".");
  if (v !== PREFIX || !ivB || !ctB) throw new Error("bad_format");
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64UrlDecode(ivB) as BufferSource, additionalData: te(aad) as BufferSource },
    await aesKey(key, ["decrypt"]),
    base64UrlDecode(ctB) as BufferSource,
  );
  return new Uint8Array(pt);
}

const wrapAad = (nickname: string) => `zpass/wrap/v1/${normalizeNickname(nickname)}`;
const vaultAad = (accountId: string) => `zpass/vault/v1/${accountId}`;

export function wrapMaster(wrapKey: Uint8Array, master: Uint8Array, nickname: string): Promise<string> {
  return seal(wrapKey, master, wrapAad(nickname));
}

export function unwrapMaster(wrapKey: Uint8Array, wrapped: string, nickname: string): Promise<Uint8Array> {
  return open(wrapKey, wrapped, wrapAad(nickname));
}

// ---- vault ----

/** One pass as kept in the vault: the same fields as the browser pass store. */
export interface VaultEntry {
  orderId: string;
  offerId: string;
  offerTitle?: string;
  secretHex: string;
  pubkeyHex: string;
  createdAt: number;
}

const HEX32 = /^[0-9a-f]{64}$/;
const ID = /^[0-9a-f]{32}$/;

function isEntry(x: unknown): x is VaultEntry {
  const e = x as VaultEntry;
  return (
    !!e &&
    typeof e === "object" &&
    typeof e.orderId === "string" &&
    ID.test(e.orderId) &&
    typeof e.offerId === "string" &&
    e.offerId.length > 0 &&
    e.offerId.length <= 200 &&
    typeof e.secretHex === "string" &&
    HEX32.test(e.secretHex) &&
    typeof e.pubkeyHex === "string" &&
    HEX32.test(e.pubkeyHex) &&
    typeof e.createdAt === "number" &&
    (e.offerTitle === undefined || (typeof e.offerTitle === "string" && e.offerTitle.length <= 300))
  );
}

/** Keeps only the vault fields (drops `gift` and anything else). */
export function toEntry(p: VaultEntry): VaultEntry {
  return {
    orderId: p.orderId,
    offerId: p.offerId,
    ...(p.offerTitle ? { offerTitle: p.offerTitle } : {}),
    secretHex: p.secretHex,
    pubkeyHex: p.pubkeyHex,
    createdAt: p.createdAt,
  };
}

export async function encryptVault(key: Uint8Array | CryptoKey, entries: VaultEntry[], accountId: string): Promise<string> {
  const body = JSON.stringify({ v: 1, passes: entries.map(toEntry) });
  return seal(key, te(body), vaultAad(accountId));
}

export async function decryptVault(key: Uint8Array | CryptoKey, sealed: string | null, accountId: string): Promise<VaultEntry[]> {
  if (!sealed) return [];
  const body = JSON.parse(new TextDecoder().decode(await open(key, sealed, vaultAad(accountId)))) as { v?: number; passes?: unknown[] };
  if (body.v !== 1 || !Array.isArray(body.passes)) throw new Error("bad_vault");
  return body.passes.filter(isEntry).map(toEntry);
}

/**
 * Union by orderId. An entry already in `base` always wins: a sync never replaces a key with a different one.
 * Returns the merged list and whether anything was added.
 */
export function mergeEntries(base: VaultEntry[], incoming: VaultEntry[]): { merged: VaultEntry[]; added: number } {
  const byId = new Map(base.map((e) => [e.orderId, e]));
  let added = 0;
  for (const e of incoming) {
    if (!byId.has(e.orderId)) {
      byId.set(e.orderId, toEntry(e));
      added++;
    }
  }
  const merged = [...byId.values()].sort((a, b) => a.createdAt - b.createdAt);
  return { merged, added };
}

export function toHex(b: Uint8Array): string {
  return bytesToHex(b);
}
