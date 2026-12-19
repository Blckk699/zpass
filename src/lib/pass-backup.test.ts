import { describe, expect, it, vi } from "vitest";
import { backupLink, importBackup, parseBackupFragment } from "./pass-backup";
import { generatePassKey } from "./crypto";

const pass = { orderId: "ord_1", offerId: "off_1", secretHex: "ab".repeat(32) };

describe("pass-backup", () => {
  it("builds link with fragment only", () => {
    const link = backupLink("https://zpass.test/", pass);
    const u = new URL(link);
    expect(u.pathname).toBe("/p/ord_1");
    expect(u.search).toBe(""); // secret never in query
    expect(u.hash).toMatch(/^#k=[A-Za-z0-9_-]{43}&o=off_1$/);
  });

  it("fragment is never part of an HTTP request URL", () => {
    // fetch()/navigation strip the fragment before sending; URL.href keeps it, but the request target does not.
    const u = new URL(backupLink("https://zpass.test", pass));
    expect(u.pathname + u.search).not.toContain("k=");
  });

  it("round-trips", () => {
    const link = backupLink("https://x.y", pass);
    expect(parseBackupFragment(new URL(link).hash)).toEqual({ secretHex: pass.secretHex, offerId: "off_1" });
  });

  it("rejects bad fragments", () => {
    for (const h of ["", "#", "#k=abc&o=x", "#k=" + "A".repeat(43) + "&o=", "#o=x", "#k=%%%&o=x", "#k=" + "A".repeat(100) + "&o=x"])
      expect(parseBackupFragment(h)).toBeNull();
  });

  it("imports and derives pubkey", async () => {
    const key = await generatePassKey();
    const link = backupLink("https://x.y", { orderId: "o9", offerId: "f", secretHex: key.secretHex });
    const save = vi.fn().mockResolvedValue(undefined);
    const p = await importBackup("o9", new URL(link).hash, save);
    expect(p?.pubkeyHex).toBe(key.pubkeyHex);
    expect(save).toHaveBeenCalledOnce();
    expect(await importBackup("o9", "#k=zz&o=f", save)).toBeNull();
    expect(save).toHaveBeenCalledOnce();
  });
});
