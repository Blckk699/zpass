import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown } from "./markdown";

describe("course markdown", () => {
  it("parses common blocks", () => {
    const b = parseMarkdown("# Title\n\nText **bold** and *it*.\n\n- a\n- b\n\n1. x\n\n> q\n\n```\n<b>code</b>\n```\n\n---");
    expect(b.map((x) => x.t)).toEqual(["h", "p", "ul", "ol", "quote", "pre", "hr"]);
    expect(b[0]).toEqual({ t: "h", level: 2, c: [{ t: "text", v: "Title" }] });
    expect(b[5]).toEqual({ t: "pre", v: "<b>code</b>" });
  });
  it("keeps raw HTML as literal text", () => {
    expect(parseMarkdown("<script>alert(1)</script>")).toEqual([{ t: "p", c: [{ t: "text", v: "<script>alert(1)</script>" }] }]);
  });
  it("links only http(s) and mailto", () => {
    expect(parseInline("[ok](https://a.io)")).toEqual([{ t: "link", href: "https://a.io/", c: [{ t: "text", v: "ok" }] }]);
    expect(parseInline("[x](javascript:alert(1))")).toEqual([{ t: "text", v: "x" }]);
    expect(parseInline("[w](https://en.wikipedia.org/wiki/A_(b))")[0]).toMatchObject({ t: "link", href: "https://en.wikipedia.org/wiki/A_(b)" });
    expect(parseInline("[x](data:text/html,hi)")).toEqual([{ t: "text", v: "x" }]);
    expect(parseInline("[m](mailto:a@b.c)")[0]).toMatchObject({ t: "link", href: "mailto:a@b.c" });
  });
});

describe("linear time on hostile input (#63)", () => {
  const N = 200_000;
  const cases: Record<string, string> = {
    "unclosed stars": "*".repeat(N),
    "unclosed bold": "**a ".repeat(N / 4),
    "unclosed underscores": "_a".repeat(N / 2),
    "unclosed backticks": "`a".repeat(N / 2),
    "open brackets": "[".repeat(N),
    "labels without url": "[a](".repeat(N / 4),
    "brackets then one far close": "[".repeat(N - 3) + "](x",
    "nested emphasis": "*_".repeat(N / 4) + "x" + "_*".repeat(N / 4),
    "heading with spaces": "# a" + " ".repeat(N) + "x",
    "heading of hashes": "# " + "# ".repeat(N / 2),
    "many short links": "[a](https://e.kz) ".repeat(N / 18),
    "long url": "[a](" + "a".repeat(N) + ")",
    "list lines": "- *a\n".repeat(N / 5),
    "escapes": "\\*".repeat(N / 2),
  };
  for (const [name, src] of Object.entries(cases)) {
    it(`${name}: ${src.length} chars well under 100 ms`, () => {
      parseMarkdown(src); // warm up the JIT
      // Best of three: a quadratic parser takes seconds here, so the bound still bites, but one run that a busy
      // test worker happens to deschedule no longer fails the suite.
      let best = Infinity;
      for (let i = 0; i < 3; i++) {
        const t0 = performance.now();
        parseMarkdown(src);
        best = Math.min(best, performance.now() - t0);
      }
      expect(best).toBeLessThan(100);
    });
  }

  it("keeps the same output for ordinary markdown", () => {
    expect(parseInline("a **b *c* d** [x](https://e.kz/(y)) `z` \\*")).toEqual([
      { t: "text", v: "a " },
      { t: "strong", c: [{ t: "text", v: "b " }, { t: "em", c: [{ t: "text", v: "c" }] }, { t: "text", v: " d" }] },
      { t: "text", v: " " },
      { t: "link", href: "https://e.kz/(y)", c: [{ t: "text", v: "x" }] },
      { t: "text", v: " " },
      { t: "code", v: "z" },
      { t: "text", v: " *" },
    ]);
    expect(parseMarkdown("## Title ##")).toEqual([{ t: "h", level: 3, c: [{ t: "text", v: "Title" }] }]);
  });

  it("stops nesting emphasis past the depth cap", () => {
    const deep = "*_".repeat(20) + "x" + "_*".repeat(20);
    let depth = 0;
    let node: unknown = parseInline(deep)[0];
    while (node && typeof node === "object" && "c" in node) {
      depth++;
      node = (node as { c: unknown[] }).c[0];
    }
    expect(depth).toBeLessThanOrEqual(8);
  });
});
