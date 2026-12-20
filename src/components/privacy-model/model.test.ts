// Every locale's privacyModel.json has text for every party, step and limit the page renders.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INTRO, LIMITS, PARTIES, STEPS, type PartyText, type StepText } from "./model";

const LOCALES = ["en", "ru", "kk"] as const;
const load = (l: string) =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", l, "privacyModel.json"), "utf8")) as {
    intro: Record<string, { title: string; body: string }>;
    parties: Record<string, PartyText>;
    flow: Record<string, StepText>;
    limits: Record<string, { title: string; body: string }>;
    [k: string]: unknown;
  };

const nonEmpty = (s: unknown) => typeof s === "string" && s.trim().length > 0;

describe.each(LOCALES)("privacyModel messages (%s)", (locale) => {
  const m = load(locale);

  it("has the same top-level keys as English", () => {
    expect(Object.keys(m).sort()).toEqual(Object.keys(load("en")).sort());
  });

  it("covers every intro point and limit", () => {
    for (const k of INTRO) expect(nonEmpty(m.intro[k]?.title) && nonEmpty(m.intro[k]?.body)).toBe(true);
    for (const k of LIMITS) expect(nonEmpty(m.limits[k]?.title) && nonEmpty(m.limits[k]?.body)).toBe(true);
  });

  it("gives every party something it sees, something it does not, and a reason", () => {
    for (const p of PARTIES) {
      const t = m.parties[p];
      expect(nonEmpty(t?.role), p).toBe(true);
      expect(t.sees.length, p).toBeGreaterThan(0);
      expect(t.notSees.length, p).toBeGreaterThan(0);
      expect([...t.sees, ...t.notSees].every(nonEmpty), p).toBe(true);
      expect(nonEmpty(t.why), p).toBe(true);
    }
  });

  it("says who learns what at every flow step, with the same counts as English", () => {
    const en = load("en");
    for (const s of STEPS) {
      const t = m.flow[s];
      expect(nonEmpty(t?.title) && nonEmpty(t.body) && nonEmpty(t.chip), s).toBe(true);
      expect(t.learns.length, s).toBe(en.flow[s].learns.length);
      expect(t.learns.every((l) => nonEmpty(l.who) && nonEmpty(l.what)), s).toBe(true);
    }
  });

  it("shows the memo format in the request step", () => {
    expect(m.flow.request.body).toContain("ZPASS1:");
  });
});
