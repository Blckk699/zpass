// Safe renderer for offer descriptions: plain paragraphs only, never raw HTML (React escapes everything).
// README "OfferHeader": prose in t-body-lg, under 34em.
export function Text({ children }: { children: string }) {
  const paras = children.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="zp-prose">
      {paras.map((p, i) => (
        <p key={i} className="whitespace-pre-line">{p}</p>
      ))}
    </div>
  );
}
