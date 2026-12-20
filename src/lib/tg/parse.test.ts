import { describe, expect, it } from "vitest";
import { isLinkCode, parseCommand, parseRequest, parseStartPayload, shareKzt, shareZat } from "./parse";

describe("parseRequest", () => {
  it("reads tenge with a note", () => {
    expect(parseRequest("5000 for dinner")).toEqual({ ok: true, currency: "kzt", amountKzt: 5000, parts: 1, note: "dinner" });
    expect(parseRequest("5000 за ужин")).toMatchObject({ amountKzt: 5000, note: "ужин" });
    expect(parseRequest("5000₸ такси")).toMatchObject({ currency: "kzt", amountKzt: 5000, note: "такси" });
    expect(parseRequest("  1500  ")).toMatchObject({ amountKzt: 1500, note: "" });
  });
  it("reads ZEC with unit as a word or glued", () => {
    expect(parseRequest("0.01 zec pizza")).toEqual({ ok: true, currency: "zec", amountZat: 1_000_000n, parts: 1, note: "pizza" });
    expect(parseRequest("0,5ZEC")).toMatchObject({ currency: "zec", amountZat: 50_000_000n });
    expect(parseRequest("1 TAZ")).toMatchObject({ currency: "zec", amountZat: 100_000_000n });
  });
  it("reads a split token anywhere", () => {
    expect(parseRequest("20000 dinner x4")).toMatchObject({ amountKzt: 20000, parts: 4, note: "dinner" });
    expect(parseRequest("x3 0.03 zec")).toMatchObject({ currency: "zec", parts: 3 });
    expect(parseRequest("9000 /3 кино")).toMatchObject({ parts: 3, note: "кино" });
    expect(parseRequest("9000 х2")).toMatchObject({ parts: 2 }); // Cyrillic х
  });
  it("rejects bad input", () => {
    expect(parseRequest("")).toEqual({ ok: false, error: "empty" });
    expect(parseRequest("dinner 5000")).toEqual({ ok: false, error: "no_amount" });
    expect(parseRequest("50")).toEqual({ ok: false, error: "too_small" });
    expect(parseRequest("99999999")).toEqual({ ok: false, error: "too_large" });
    expect(parseRequest("100.5")).toEqual({ ok: false, error: "bad_amount" });
    expect(parseRequest("0.000000001 zec")).toEqual({ ok: false, error: "bad_amount" });
    expect(parseRequest("0.000001 zec")).toEqual({ ok: false, error: "too_small" });
    expect(parseRequest("11 zec")).toEqual({ ok: false, error: "too_large" });
    expect(parseRequest("5000 x1")).toEqual({ ok: false, error: "bad_parts" });
    expect(parseRequest("5000 x21")).toEqual({ ok: false, error: "bad_parts" });
    expect(parseRequest("x4")).toEqual({ ok: false, error: "no_amount" });
  });
  it("caps the note", () => {
    const r = parseRequest("5000 " + "a".repeat(200));
    expect(r.ok && r.note.length).toBe(80);
  });
});

describe("start payloads and commands", () => {
  it("parses deep links", () => {
    expect(parseStartPayload("j_" + "a".repeat(32))).toEqual({ kind: "join", offerId: "a".repeat(32) });
    expect(parseStartPayload("o_0123456789")).toEqual({ kind: "link", code: "0123456789" });
    expect(parseStartPayload("j_short")).toEqual({ kind: "none" });
    expect(parseStartPayload(undefined)).toEqual({ kind: "none" });
  });
  it("parses commands", () => {
    expect(parseCommand("/start j_x")).toEqual({ name: "start", to: undefined, arg: "j_x" });
    expect(parseCommand("/link@ZPassKZ_bot  abc ")).toEqual({ name: "link", to: "zpasskz_bot", arg: "abc" });
    expect(parseCommand("hello")).toBeNull();
    expect(isLinkCode("0123456789")).toBe(true);
    expect(isLinkCode("012345678")).toBe(false);
  });
  it("splits shares rounding up", () => {
    expect(shareZat(1_000_000n, 3)).toBe(333_334n);
    expect(shareKzt(10000, 3)).toBe(3334);
  });
});
