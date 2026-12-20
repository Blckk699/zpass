// Tiny markdown parser for course pages (ticket #7). Produces a plain AST that is rendered with React,
// so raw HTML is never interpreted: `<script>` stays literal text. Links are kept only for http(s)/mailto.
// Supported: # headings, paragraphs, - / 1. lists, > quotes, ``` code blocks, ---, **bold**, *italic*, `code`, [text](url).

export type Inline =
  | { t: "text"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "br" };

export type Block =
  | { t: "h"; level: 2 | 3 | 4; c: Inline[] }
  | { t: "p"; c: Inline[] }
  | { t: "ul" | "ol"; items: Inline[][] }
  | { t: "quote"; c: Inline[] }
  | { t: "pre"; v: string }
  | { t: "hr" };

export function safeHref(raw: string): string | null {
  const s = raw.trim();
  if (/^mailto:[^\s]+$/i.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "http:" || u.protocol === "https:") return u.toString();
  } catch {
    /* not absolute */
  }
  return null;
}

/** #63: nesting depth for **bold** / *italic*; deeper markers stay literal text. */
const MAX_INLINE_DEPTH = 8;
/** #63: longest link label and URL that are still parsed as a link. */
const MAX_LABEL = 1000;
const MAX_HREF = 2048;

/**
 * Next index of `tok` at or after `from`, or -1. Positions only grow while one string is parsed, so each answer is
 * reused until the scan passes it: the parse stays linear even when markers never close (`****…`, `[[[[…`).
 */
function finder(src: string) {
  const cache = new Map<string, { from: number; at: number }>();
  return (tok: string, from: number): number => {
    const hit = cache.get(tok);
    if (hit && from >= hit.from && (hit.at === -1 || hit.at >= from)) return hit.at;
    const at = src.indexOf(tok, from);
    cache.set(tok, { from, at });
    return at;
  };
}

export function parseInline(src: string): Inline[] {
  return inline(src, 0, src.length, finder(src), new Map(), 0);
}

function inline(
  src: string,
  from: number,
  to: number,
  next: (tok: string, from: number) => number,
  hrefs: Map<number, number>,
  depth: number,
): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ t: "text", v: buf });
    buf = "";
  };
  // A closing marker must lie inside the current span.
  const close = (tok: string, at: number) => {
    const e = next(tok, at);
    return e !== -1 && e + tok.length <= to ? e : -1;
  };
  let i = from;
  while (i < to) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < to && /[\\`*_[\]()#>\-!]/.test(src[i + 1])) {
      buf += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === "\n") {
      flush();
      out.push({ t: "br" });
      i++;
      continue;
    }
    if (ch === "`") {
      const end = close("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: "code", v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (depth < MAX_INLINE_DEPTH && (src.startsWith("**", i) || src.startsWith("__", i)) && i + 2 <= to) {
      const mark = src.slice(i, i + 2);
      const end = close(mark, i + 2);
      if (end > i + 2) {
        flush();
        out.push({ t: "strong", c: inline(src, i + 2, end, finder(src), hrefs, depth + 1) });
        i = end + 2;
        continue;
      }
    }
    if (depth < MAX_INLINE_DEPTH && (ch === "*" || ch === "_") && i + 1 < to && src[i + 1] !== " ") {
      const end = close(ch, i + 1);
      if (end > i + 1 && src[end - 1] !== " ") {
        flush();
        out.push({ t: "em", c: inline(src, i + 1, end, finder(src), hrefs, depth + 1) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "[") {
      const m = link(src, i, to, next, hrefs);
      if (m) {
        flush();
        const href = safeHref(m.href);
        const label = inline(src, i + 1, m.labelEnd, finder(src), hrefs, depth + 1);
        if (href) out.push({ t: "link", href, c: label });
        else out.push(...label); // unsafe scheme: keep only the text
        i = m.end;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

/**
 * Index of the `)` closing a link URL that starts at `start`, or -1. Same grammar as before: one or more of a
 * non-space non-paren char or a `(…)` group without spaces or parens. Bounded by MAX_HREF.
 */
function hrefEnd(src: string, start: number): number {
  const limit = Math.min(src.length, start + MAX_HREF);
  let j = start;
  while (j < limit) {
    const c = src[j];
    if (c === ")") return j > start ? j : -1;
    if (/\s/.test(c)) return -1;
    if (c === "(") {
      let k = j + 1;
      while (k < limit && src[k] !== ")" && src[k] !== "(" && !/\s/.test(src[k])) k++;
      if (k >= limit || src[k] !== ")") return -1;
      j = k + 1;
      continue;
    }
    j++;
  }
  return -1;
}

/** `[label](href)` starting at `i`: bounded lengths, no newline in the label, each URL scanned once. */
function link(
  src: string,
  i: number,
  to: number,
  next: (tok: string, from: number) => number,
  hrefs: Map<number, number>,
): { labelEnd: number; href: string; end: number } | null {
  const labelEnd = next("]", i + 1);
  if (labelEnd <= i + 1 || labelEnd - i > MAX_LABEL || labelEnd + 1 >= to || src[labelEnd + 1] !== "(") return null;
  const nl = next("\n", i + 1);
  if (nl !== -1 && nl < labelEnd) return null;
  let close = hrefs.get(labelEnd);
  if (close === undefined) hrefs.set(labelEnd, (close = hrefEnd(src, labelEnd + 2)));
  if (close === -1 || close + 1 > to) return null;
  return { labelEnd, href: src.slice(labelEnd + 2, close), end: close + 1 };
}

const UL = /^\s*[-*+]\s+(.*)$/;
const OL = /^\s*\d{1,9}[.)]\s+(.*)$/;
const HEADING = /^(#{1,6})\s+/;
const HR = /^\s*([-*_])(\s*\1){2,}\s*$/;
const FENCE = /^\s*(```|~~~)/;

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i++]);
      i++; // closing fence (or end)
      blocks.push({ t: "pre", v: body.join("\n") });
      continue;
    }
    const h = HEADING.exec(line);
    if (h) {
      const level = Math.min(4, Math.max(2, h[1].length + 1)) as 2 | 3 | 4;
      // Strip the closing #s by hand: a lazy regex here backtracks quadratically on long lines (#63).
      blocks.push({ t: "h", level, c: parseInline(line.slice(h[0].length).trimEnd().replace(/\s#+$|^#+$/, "").trimEnd()) });
      i++;
      continue;
    }
    if (HR.test(line)) {
      blocks.push({ t: "hr" });
      i++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ""));
      blocks.push({ t: "quote", c: parseInline(body.join("\n")) });
      continue;
    }
    const listRe = UL.test(line) ? UL : OL.test(line) ? OL : null;
    if (listRe) {
      const items: Inline[][] = [];
      while (i < lines.length && listRe.test(lines[i])) items.push(parseInline(listRe.exec(lines[i++])![1]));
      blocks.push({ t: listRe === UL ? "ul" : "ol", items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !FENCE.test(lines[i]) &&
      !HEADING.test(lines[i]) &&
      !HR.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !UL.test(lines[i]) &&
      !OL.test(lines[i])
    )
      para.push(lines[i++].trim());
    blocks.push({ t: "p", c: parseInline(para.join("\n")) });
  }
  return blocks;
}
