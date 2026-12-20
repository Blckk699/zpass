// The privacy and terms texts must have the same structure in every locale: same sections, same anchors.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locales";

type Section = { id: string; title: string; body: (string | string[])[] };
type Legal = Record<string, unknown> & { privacy: { sections: Section[] }; terms: { sections: Section[] } };

const load = (l: string): Legal => JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", l, "legal.json"), "utf8"));

describe("legal texts", () => {
  const en = load("en");
  for (const l of LOCALES) {
    const m = load(l);
    for (const doc of ["privacy", "terms"] as const) {
      it(`${l} ${doc}: same section ids as en, non-empty bodies`, () => {
        expect(m[doc].sections.map((s) => s.id)).toEqual(en[doc].sections.map((s) => s.id));
        for (const s of m[doc].sections) {
          expect(s.title.trim()).not.toBe("");
          expect(s.body.length).toBeGreaterThan(0);
        }
        expect(new Set(m[doc].sections.map((s) => s.id)).size).toBe(m[doc].sections.length);
      });
    }
    it(`${l}: carries the effective date and the not-legal-advice notice`, () => {
      expect(m.effective).toMatch(/20/);
      expect(m.effective).toMatch(/2026/);
      expect(typeof m.notice).toBe("string");
    });
  }
});
