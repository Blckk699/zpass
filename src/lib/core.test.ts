import { describe, expect, it } from "vitest";
import {
  buildZip321,
  encodeMemo,
  fingerprint,
  parseMemo,
  parseZip321,
  zatToZec,
  zecToZat,
} from "./protocol";
import { generatePassKey, pubkeyFromSecret, signChallenge, verifyChallenge } from "./crypto";
import { evaluatePayment, quoteZat, type PaymentInput } from "./payment";

const PK = "a".repeat(64);
const UA = "utest1qqqqexampleunifiedaddress";

describe("memo", () => {
  it("round-trips and tolerates zero padding", () => {
    const memo = encodeMemo(PK);
    expect(memo).toBe(`ZPASS1:${PK}`);
    expect(parseMemo(memo + "\0\0\0")).toBe(PK);
  });
  it("rejects foreign or malformed memos", () => {
    expect(parseMemo("hello")).toBeNull();
    expect(parseMemo("ZPASS1:xyz")).toBeNull();
    expect(parseMemo(null)).toBeNull();
    expect(() => encodeMemo("abc")).toThrow();
  });
});

describe("amounts", () => {
  it("formats zatoshis per ZIP-321", () => {
    expect(zatToZec(100_000_000n)).toBe("1");
    expect(zatToZec(1n)).toBe("0.00000001");
    expect(zatToZec(123_450_000n)).toBe("1.2345");
  });
  it("parses ZEC strings", () => {
    expect(zecToZat("1.2345")).toBe(123_450_000n);
    expect(() => zecToZat("1,5")).toThrow();
    expect(() => zecToZat("0.123456789")).toThrow();
  });
});

describe("ZIP-321", () => {
  it("builds a URI with base64url memo and no padding", () => {
    const uri = buildZip321({ address: UA, amountZat: 1_500_000n, memo: encodeMemo(PK), message: "Meetup #1" });
    expect(uri.startsWith(`zcash:${UA}?amount=0.015&memo=`)).toBe(true);
    expect(uri).not.toMatch(/memo=[^&]*[+/=]/);
    const parsed = parseZip321(uri);
    expect(parsed.amountZat).toBe(1_500_000n);
    expect(parseMemo(parsed.memo)).toBe(PK);
    expect(parsed.message).toBe("Meetup #1");
  });
  it("refuses a memo to a transparent address", () => {
    expect(() => buildZip321({ address: "tmXYZ", amountZat: 1n, memo: "x" })).toThrow();
  });
});

describe("pass keys and challenges", () => {
  it("signs and verifies a challenge with domain separation", async () => {
    const k = await generatePassKey();
    expect(await pubkeyFromSecret(k.secretHex)).toBe(k.pubkeyHex);
    const sig = await signChallenge(k.secretHex, "checkin", "ch1", "offerA");
    expect(await verifyChallenge(k.pubkeyHex, sig, "checkin", "ch1", "offerA")).toBe(true);
    // A signature cannot be replayed for another challenge, offer or purpose.
    expect(await verifyChallenge(k.pubkeyHex, sig, "checkin", "ch2", "offerA")).toBe(false);
    expect(await verifyChallenge(k.pubkeyHex, sig, "checkin", "ch1", "offerB")).toBe(false);
    expect(await verifyChallenge(k.pubkeyHex, sig, "access", "ch1", "offerA")).toBe(false);
    expect(await verifyChallenge(k.pubkeyHex, "00", "checkin", "ch1", "offerA")).toBe(false);
  });
  it("fingerprint is 16 hex chars and stable", () => {
    expect(fingerprint(PK)).toMatch(/^[0-9a-f]{16}$/);
    expect(fingerprint(PK)).toBe(fingerprint(PK));
  });
});

describe("payment rule", () => {
  const base: PaymentInput = {
    offerType: "event",
    quoteZat: 1_000_000n,
    quoteExpiresAt: 1_000,
    receivedZat: 1_000_000n,
    minConfirmations: 1,
    requiredConfirmations: 1,
    paidAt: 500,
  };
  it("quotes KZT → zat rounding up", () => {
    expect(quoteZat(5000, 250_000)).toBe(2_000_000n);
    expect(quoteZat(1, 3)).toBe(33_333_334n);
  });
  it("awaiting / seen / paid", () => {
    expect(evaluatePayment({ ...base, receivedZat: 0n, minConfirmations: null })).toBe("awaiting");
    expect(evaluatePayment({ ...base, minConfirmations: 0 })).toBe("seen");
    expect(evaluatePayment(base)).toBe("paid");
  });
  it("applies 1% tolerance", () => {
    expect(evaluatePayment({ ...base, receivedZat: 990_000n })).toBe("paid");
    expect(evaluatePayment({ ...base, receivedZat: 989_999n })).toBe("underpaid");
  });
  it("late payment is checked against the current quote", () => {
    const late = { ...base, paidAt: 2_000 };
    expect(evaluatePayment({ ...late, currentQuoteZat: 900_000n })).toBe("paid");
    expect(evaluatePayment({ ...late, currentQuoteZat: 1_200_000n })).toBe("underpaid");
    expect(evaluatePayment(late)).toBe("underpaid");
  });
  it("fundraiser accepts any positive amount", () => {
    expect(evaluatePayment({ ...base, offerType: "fundraiser", receivedZat: 1n })).toBe("paid");
  });
});
