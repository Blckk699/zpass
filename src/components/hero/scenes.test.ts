import { describe, expect, it } from "vitest";
import { HERO_SCENES, sceneAt, scrambleFrame } from "./scenes";

describe("sceneAt", () => {
  it("keeps the contract order", () => {
    expect(HERO_SCENES).toEqual(["ticket", "donation", "course", "membership", "fundraiser", "split"]);
  });
  it("wraps any index", () => {
    expect(sceneAt(0)).toBe("ticket");
    expect(sceneAt(3)).toBe("membership");
    expect(sceneAt(4)).toBe("fundraiser");
    expect(sceneAt(5)).toBe("split");
    expect(sceneAt(6)).toBe("ticket");
    expect(sceneAt(-1)).toBe("split");
    expect(sceneAt(Number.NaN)).toBe("ticket");
  });
});

describe("scrambleFrame", () => {
  const text = "Zcash Meetup · 20 Dec";
  it("returns the text at the end", () => {
    expect(scrambleFrame(text, 1, 7)).toBe(text);
    expect(scrambleFrame(text, 2, 7)).toBe(text);
  });
  it("keeps length, spaces and punctuation", () => {
    const f = scrambleFrame(text, 0, 7);
    expect(Array.from(f)).toHaveLength(Array.from(text).length);
    expect(f[5]).toBe(" ");
    expect(f.includes("·")).toBe(true);
    expect(f).not.toBe(text);
  });
  it("resolves from the left", () => {
    const f = scrambleFrame(text, 0.5, 3);
    const half = Math.floor(Array.from(text).length * 0.5);
    expect(f.slice(0, half)).toBe(text.slice(0, half));
  });
  it("is deterministic for a seed and works on Cyrillic", () => {
    expect(scrambleFrame("Клуб строителей", 0.2, 9)).toBe(scrambleFrame("Клуб строителей", 0.2, 9));
    expect(scrambleFrame("Клуб строителей", 0.2, 9)).not.toBe("Клуб строителей");
  });
});
