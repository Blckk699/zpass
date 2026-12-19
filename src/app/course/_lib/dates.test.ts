import { describe, expect, it } from "vitest";
import { shortDay, shortDayTime } from "./dates";

// 2026-12-20 14:42 UTC = 19:42 in Astana.
const T = Date.UTC(2026, 11, 20, 14, 42);

describe("course/fundraiser short dates", () => {
  it("formats day and time in Astana time per locale", () => {
    expect(shortDayTime(T, "ru", T)).toBe("20 дек, 19:42");
    expect(shortDayTime(T, "en", T)).toBe("20 Dec, 19:42");
    expect(shortDayTime(T, "kk", T)).toBe("20 жел, 19:42");
  });
  it("shifts across midnight to the Astana day and adds a year only when it differs", () => {
    expect(shortDay(Date.UTC(2026, 11, 31, 20, 0), "en", T)).toBe("1 Jan 2027");
    expect(shortDay(Date.UTC(2025, 0, 5, 3, 0), "kk", T)).toBe("5 қаң 2025");
  });
});
