import { describe, expect, it } from "vitest";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { WORDLIST } from "./wordlist";
import {
  decryptVault,
  derivePasswordKeys,
  deriveSeedKeys,
  encryptVault,
  entropyToMnemonic,
  importVaultKey,
  mergeEntries,
  mnemonicToEntropy,
  newEntropy,
  open,
  passwordSalt,
  passwordStrength,
  seal,
  splitMnemonic,
  unwrapMaster,
  validateNickname,
  vaultKeyBytes,
  verifierOf,
  wrapMaster,
  type VaultEntry,
} from "./crypto";

/** Cheap Argon2 cost for tests only. */
const FAST = { m: 64, t: 1, p: 1 };

const entry = (n: number, extra: Partial<VaultEntry> = {}): VaultEntry => ({
  orderId: n.toString(16).padStart(32, "0"),
  offerId: "offer",
  secretHex: "11".repeat(32),
  pubkeyHex: "22".repeat(32),
  createdAt: n,
  ...extra,
});

describe("wordlist", () => {
  it("is the official BIP-39 English list", () => {
    expect(WORDLIST).toHaveLength(2048);
    expect(bytesToHex(sha256(utf8ToBytes(WORDLIST.join("\n") + "\n")))).toBe(
      "2f5eed53a4727b4bf8880d8f3f199efc90e58503646d9ff8eff3a2ed3b24dbda",
    );
  });
});

describe("BIP-39", () => {
  // Official test vectors (trezor/python-mnemonic vectors.json), 128-bit entropy.
  const vectors: [string, string][] = [
    ["00000000000000000000000000000000", "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"],
    ["7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f", "legal winner thank year wave sausage worth useful legal winner thank yellow"],
    ["80808080808080808080808080808080", "letter advice cage absurd amount doctor acoustic avoid letter advice cage above"],
    ["ffffffffffffffffffffffffffffffff", "zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo zoo wrong"],
    ["9e885d952ad362caeb4efe34a8e91bd2", "ozone drill grab fiber curtain grace pudding thank cruise elder eight picnic"],
  ];
  it.each(vectors)("encodes and decodes %s", (hex, phrase) => {
    expect(entropyToMnemonic(hexToBytes(hex)).join(" ")).toBe(phrase);
    const back = mnemonicToEntropy(splitMnemonic(`  ${phrase.toUpperCase()}\n`));
    expect(back.ok && bytesToHex(back.entropy)).toBe(hex);
  });
  it("round-trips random seeds", () => {
    for (let i = 0; i < 20; i++) {
      const e = newEntropy();
      const r = mnemonicToEntropy(entropyToMnemonic(e));
      expect(r.ok && bytesToHex(r.entropy)).toBe(bytesToHex(e));
    }
  });
  it("names what is wrong", () => {
    const ok = vectors[1][1].split(" ");
    expect(mnemonicToEntropy(ok.slice(0, 11))).toEqual({ ok: false, error: "count" });
    expect(mnemonicToEntropy([...ok.slice(0, 4), "zcashh", ...ok.slice(5)])).toEqual({ ok: false, error: "word", index: 4 });
    // Swapping two words keeps every word valid but breaks the checksum.
    expect(mnemonicToEntropy([ok[1], ok[0], ...ok.slice(2)])).toEqual({ ok: false, error: "checksum" });
  });
});

describe("nickname and password", () => {
  it("normalizes nicknames and refuses odd ones", () => {
    expect(validateNickname("  Aigerim.K ")).toBe("aigerim.k");
    for (const bad of ["ab", "a".repeat(33), "-lead", "with space", "кириллица", "a@b", 5, null]) expect(validateNickname(bad)).toBeNull();
  });
  it("rates length and passphrases above symbols", () => {
    expect(passwordStrength("Sh0rt!")).toBe("short");
    expect(passwordStrength("password12")).toBe("weak");
    expect(passwordStrength("Tumbleweed2026")).toBe("ok");
    expect(passwordStrength("horse battery staple almaty")).toBe("strong");
  });
});

describe("key derivation", () => {
  it("is deterministic per (password, nickname) and case-insensitive in the nickname", async () => {
    const a = await derivePasswordKeys("correct horse", "Aidar", FAST);
    const b = await derivePasswordKeys("correct horse", "aidar", FAST);
    const c = await derivePasswordKeys("correct horse", "aidar2", FAST);
    const d = await derivePasswordKeys("correct horsE", "aidar", FAST);
    expect(bytesToHex(a.authKey)).toBe(bytesToHex(b.authKey));
    expect(bytesToHex(a.authKey)).not.toBe(bytesToHex(c.authKey));
    expect(bytesToHex(a.authKey)).not.toBe(bytesToHex(d.authKey));
    expect(bytesToHex(a.authKey)).not.toBe(bytesToHex(a.wrapKey));
    expect(bytesToHex(passwordSalt("X"))).toBe(bytesToHex(passwordSalt("x")));
  });
  it("separates master, recovery and vault keys", () => {
    const s = deriveSeedKeys(newEntropy());
    const hexes = new Set([bytesToHex(s.master), bytesToHex(s.recoveryAuth), bytesToHex(vaultKeyBytes(s.master))]);
    expect(hexes.size).toBe(3);
    expect(verifierOf(s.recoveryAuth)).toMatch(/^[0-9a-f]{64}$/);
    expect(verifierOf(s.recoveryAuth)).not.toBe(bytesToHex(s.recoveryAuth));
  });
});

describe("wrapping and the vault", () => {
  it("unwraps the master key only with the right password and nickname", async () => {
    const { master } = deriveSeedKeys(newEntropy());
    const pk = await derivePasswordKeys("long enough pass", "nick", FAST);
    const wrapped = await wrapMaster(pk.wrapKey, master, "nick");
    expect(bytesToHex(await unwrapMaster(pk.wrapKey, wrapped, "NICK"))).toBe(bytesToHex(master));
    const wrong = await derivePasswordKeys("long enough pasS", "nick", FAST);
    await expect(unwrapMaster(wrong.wrapKey, wrapped, "nick")).rejects.toThrow();
    await expect(unwrapMaster(pk.wrapKey, wrapped, "other")).rejects.toThrow();
  });
  it("encrypts the vault, binds it to the account and detects tampering", async () => {
    const { master } = deriveSeedKeys(newEntropy());
    const key = await importVaultKey(vaultKeyBytes(master));
    const sealed = await encryptVault(key, [entry(1, { offerTitle: "Meetup" }), entry(2)], "acc1");
    expect(sealed).not.toContain("Meetup");
    expect(sealed).not.toContain("11".repeat(32));
    expect(await decryptVault(key, sealed, "acc1")).toEqual([entry(1, { offerTitle: "Meetup" }), entry(2)]);
    await expect(decryptVault(key, sealed, "acc2")).rejects.toThrow();
    const parts = sealed.split(".");
    // Change the second-to-last char of the ciphertext (a full 6 bits of data). Pick a replacement that differs
    // from that char itself: comparing against the last char left the sealed text unchanged ~1 run in 64.
    const ct = parts[2];
    const flipped = `${parts[0]}.${parts[1]}.${ct.slice(0, -2)}${ct.at(-2) === "A" ? "B" : "A"}${ct.slice(-1)}`;
    expect(flipped).not.toBe(sealed);
    await expect(decryptVault(key, flipped, "acc1")).rejects.toThrow();
    expect(await decryptVault(key, null, "acc1")).toEqual([]);
  });
  it("drops malformed entries and extra fields", async () => {
    const k = vaultKeyBytes(deriveSeedKeys(newEntropy()).master);
    const body = { v: 1, passes: [entry(1), { ...entry(2), gift: true }, { orderId: "x" }, { ...entry(3), secretHex: "zz" }] };
    const sealed = await seal(k, utf8ToBytes(JSON.stringify(body)), "zpass/vault/v1/a");
    expect(await decryptVault(k, sealed, "a")).toEqual([entry(1), entry(2)]);
    await expect(open(k, "v2.x.y", "a")).rejects.toThrow("bad_format");
  });
  it("merges by order id and never replaces an existing key", () => {
    const base = [entry(1), entry(3)];
    const incoming = [{ ...entry(1), secretHex: "33".repeat(32) }, entry(2)];
    const { merged, added } = mergeEntries(base, incoming);
    expect(added).toBe(1);
    expect(merged.map((e) => e.createdAt)).toEqual([1, 2, 3]);
    expect(merged[0].secretHex).toBe("11".repeat(32));
  });
});
