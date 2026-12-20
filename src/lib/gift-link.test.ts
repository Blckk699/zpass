import { describe, expect, it } from "vitest";
import { GREETING_MAX, cleanGreeting, giftLink, parseGiftFragment } from "./gift-link";
import { backupLink, parseBackupFragment } from "./pass-backup";

const pass = { orderId: "ord_1", offerId: "off_1", secretHex: "cd".repeat(32) };

describe("gift-link", () => {
  it("puts the key and greeting in the fragment only", () => {
    const u = new URL(giftLink("https://zpass.test/", pass, "С днём рождения! 🎉"));
    expect(u.pathname).toBe("/gift/ord_1");
    expect(u.search).toBe("");
    expect(u.hash).toMatch(/^#k=[A-Za-z0-9_-]{43}&o=off_1&m=[A-Za-z0-9_-]+$/);
    expect(u.pathname + u.search).not.toMatch(/k=|m=/);
  });

  it("round-trips key, offer and a unicode greeting", () => {
    const g = "Привет, Айгерим!\nСюйінші 🎁";
    const u = new URL(giftLink("https://x.y", pass, g));
    expect(parseGiftFragment(u.hash)).toEqual({ secretHex: pass.secretHex, offerId: "off_1", greeting: g });
  });

  it("omits m without a greeting", () => {
    const u = new URL(giftLink("https://x.y", pass, "   "));
    expect(u.hash).not.toContain("m=");
    expect(parseGiftFragment(u.hash)?.greeting).toBe("");
  });

  it("shares the backup-link fragment format", () => {
    const gift = new URL(giftLink("https://x.y", pass, "hi"));
    const backup = new URL(backupLink("https://x.y", pass));
    expect(gift.hash.startsWith(backup.hash)).toBe(true);
    expect(parseBackupFragment(gift.hash)).toEqual(parseBackupFragment(backup.hash));
    // A plain backup link is also a valid gift fragment (no greeting).
    expect(parseGiftFragment(backup.hash)).toEqual({ ...parseBackupFragment(backup.hash), greeting: "" });
  });

  it("rejects a bad key, tolerates a bad greeting", () => {
    expect(parseGiftFragment("#k=abc&o=x&m=aGk")).toBeNull();
    expect(parseGiftFragment("")).toBeNull();
    const ok = new URL(giftLink("https://x.y", pass)).hash;
    expect(parseGiftFragment(ok + "&m=%%%")?.greeting).toBe("");
    expect(parseGiftFragment(ok + "&m=_w")?.greeting).toBe(""); // 0xff: not UTF-8
  });

  it("cleans and caps greetings", () => {
    expect(cleanGreeting("  a\u0000b\r\n\n\n\nc  ")).toBe("ab\n\nc");
    expect(Array.from(cleanGreeting("🎁".repeat(500)))).toHaveLength(GREETING_MAX);
    const long = new URL(giftLink("https://x.y", pass, "x".repeat(1000)));
    expect(parseGiftFragment(long.hash)?.greeting).toHaveLength(GREETING_MAX);
  });
});
