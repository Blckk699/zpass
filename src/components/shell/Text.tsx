// Safe renderer for offer descriptions: plain paragraphs only, never raw HTML (React escapes everything).
export function Text({ children }: { children: string }) {
  const paras = children.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-muted">
      {paras.map((p, i) => (
        <p key={i} className="whitespace-pre-line">{p}</p>
      ))}
    </div>
  );
}
