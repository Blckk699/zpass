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
