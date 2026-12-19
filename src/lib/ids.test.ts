import { describe, expect, it } from "vitest";
import { slugify, transliterate } from "./ids";

describe("slugify", () => {
  it("transliterates Russian and Kazakh to ASCII", () => {
    expect(transliterate("Қазақ тілі")).toBe("qazaq tili");
    expect(slugify("Книги для аульной школы")).toMatch(/^knigi-dlya-aulnoi-shkoly-[0-9a-f]{6}$/);
    expect(slugify("Zcash Almaty Meetup!")).toMatch(/^zcash-almaty-meetup-[0-9a-f]{6}$/);
  });
  it("falls back when nothing is left", () => {
    expect(slugify("🎉🎉")).toMatch(/^offer-[0-9a-f]{6}$/);
  });
});
