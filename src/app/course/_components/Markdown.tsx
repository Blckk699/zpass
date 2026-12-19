// Renders the course markdown AST with React elements only (no dangerouslySetInnerHTML anywhere).
// README "zp-prose": 17/26 text under 34em, headings by weight, code in mono on the surface tone. No boxes.
import type { ReactNode } from "react";
import { parseMarkdown, type Block, type Inline } from "../_lib/markdown";

function inl(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case "text":
        return n.v;
      case "br":
        return <br key={i} />;
      case "code":
        return <code key={i}>{n.v}</code>;
      case "strong":
        return <strong key={i} className="font-semibold">{inl(n.c)}</strong>;
      case "em":
        return <em key={i}>{inl(n.c)}</em>;
      case "link":
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-3">
            {inl(n.c)}
          </a>
        );
    }
  });
}

function block(b: Block, i: number): ReactNode {
  switch (b.t) {
    case "h": {
      const H = `h${b.level}` as "h2" | "h3" | "h4";
      return <H key={i} className={b.level === 4 ? "text-body-strong mt-3" : i > 0 ? "mt-4" : undefined}>{inl(b.c)}</H>;
    }
    case "p":
      return <p key={i}>{inl(b.c)}</p>;
    case "ul":
      return <ul key={i}>{b.items.map((it, j) => <li key={j}>{inl(it)}</li>)}</ul>;
    case "ol":
      return (
        <ol key={i} className="flex list-decimal flex-col gap-1 pl-5 [&>li]:pl-1 [&>li]:before:content-none">
          {b.items.map((it, j) => <li key={j}>{inl(it)}</li>)}
        </ol>
      );
    case "quote":
      return <blockquote key={i} className="pl-4 text-text-muted">{inl(b.c)}</blockquote>;
    case "pre":
      return <pre key={i}><code>{b.v}</code></pre>;
    case "hr":
      return <hr key={i} className="my-2 border-0 border-t border-line" />;
  }
}

export function Markdown({ source }: { source: string }) {
  return <div className="zp-prose">{parseMarkdown(source).map(block)}</div>;
}
