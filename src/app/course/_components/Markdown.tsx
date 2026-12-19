// Renders the course markdown AST with React elements only (no dangerouslySetInnerHTML anywhere).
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
        return <code key={i} className="rounded bg-border/60 px-1 py-0.5 font-mono text-[0.9em]">{n.v}</code>;
      case "strong":
        return <strong key={i}>{inl(n.c)}</strong>;
      case "em":
        return <em key={i}>{inl(n.c)}</em>;
      case "link":
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-strong underline underline-offset-4">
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
      const size = b.level === 2 ? "text-2xl" : b.level === 3 ? "text-xl" : "text-lg";
      return <H key={i} className={`${size} mt-8 font-semibold tracking-tight first:mt-0`}>{inl(b.c)}</H>;
    }
    case "p":
      return <p key={i} className="mt-4 first:mt-0">{inl(b.c)}</p>;
    case "ul":
      return <ul key={i} className="mt-4 list-disc space-y-1 pl-6">{b.items.map((it, j) => <li key={j}>{inl(it)}</li>)}</ul>;
    case "ol":
      return <ol key={i} className="mt-4 list-decimal space-y-1 pl-6">{b.items.map((it, j) => <li key={j}>{inl(it)}</li>)}</ol>;
    case "quote":
      return <blockquote key={i} className="mt-4 border-l-4 border-border pl-4 text-muted">{inl(b.c)}</blockquote>;
    case "pre":
      return <pre key={i} className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface p-4 font-mono text-sm"><code>{b.v}</code></pre>;
    case "hr":
      return <hr key={i} className="my-8 border-border" />;
  }
}

export function Markdown({ source }: { source: string }) {
  return <div className="text-[16px] leading-relaxed">{parseMarkdown(source).map(block)}</div>;
}
