import { describe, expect, it } from "vitest";
import { parseFundraiserForm, transliterate } from "./validate";

describe("parseFundraiserForm", () => {
  it("accepts a title, description and optional goal", () => {
    expect(parseFundraiserForm({ title: "  Roof  ", description: "a\r\nb", goal: "500 000" })).toEqual({
      title: "Roof",
      description: "a\nb",
      goalKzt: 500000,
    });
    expect(parseFundraiserForm({ title: "Roof", description: null, goal: "" })).toEqual({ title: "Roof", description: "", goalKzt: null });
  });

  it("rejects bad input", () => {
    expect(parseFundraiserForm({ title: " ", description: "", goal: "" })).toEqual({ error: "errTitle" });
    expect(parseFundraiserForm({ title: "x".repeat(121), description: "", goal: "" })).toEqual({ error: "errTitle" });
    expect(parseFundraiserForm({ title: "x", description: "d".repeat(5001), goal: "" })).toEqual({ error: "errDescription" });
    for (const goal of ["-5", "1.5", "abc", "50", "2000000000"]) {
      expect(parseFundraiserForm({ title: "x", description: "", goal })).toEqual({ error: "errGoal" });
    }
  });
});

describe("transliterate", () => {
  it("turns Russian and Kazakh titles into ASCII", () => {
    expect(transliterate("Книги для аульной школы")).toBe("knigi dlya aulnoi shkoly");
    expect(transliterate("Қайырымдылық Әйгерім үшін")).toBe("qaiyrymdylyq aigerim ushin");
    expect(transliterate("Roof 2027 🙂")).toMatch(/^[\x00-\x7f]+$/);
  });
});
