// Share image (1200x630): gold ground, the Ticket Z mark, the wordmark and the product line in English.
// Uses the font bundled with next/og (Latin only), so the text stays English whatever the visitor's locale.
import { ImageResponse } from "next/og";
import { MARK_NOTCHES, MARK_PERF, MARK_Z } from "@/components/art";

export const alt = "ZPass — private payments and passes on Zcash, no name, no sign-up";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#17150F";
const GOLD = "#F4B728";

function Mark({ px }: { px: number }) {
  return (
    <svg width={px} height={px} viewBox="0 0 32 32">
      <path d={MARK_Z} fill={INK} />
      {MARK_NOTCHES.map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} fill={GOLD} />)}
      <path d={MARK_PERF} stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function OpengraphImage() {
  const bold = { WebkitTextStroke: `3px ${INK}` } as const; // the bundled face has one weight; the stroke thickens it
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: GOLD, color: INK }}>
        <div style={{ position: "absolute", right: -90, top: 40, display: "flex", opacity: 0.12 }}>
          <Mark px={520} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Mark px={84} />
          <div style={{ fontSize: 64, letterSpacing: -2.5, ...bold }}>ZPass</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 88, lineHeight: 1.02, letterSpacing: -4, maxWidth: 1000, ...bold }}>Private payments and passes on Zcash</div>
          <div style={{ fontSize: 36, letterSpacing: -0.8, maxWidth: 1000 }}>No name, no sign-up. Tickets, donations, courses and memberships in shielded ZEC.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28 }}>
          <div style={{ display: "flex" }}>zpass.systm.kz</div>
          <div style={{ display: "flex", gap: 12 }}>
            {["Zcash testnet", "Open source", "Viewing key only"].map((s) => (
              <div key={s} style={{ display: "flex", padding: "8px 20px", borderRadius: 999, background: INK, color: "#F8F5EC" }}>{s}</div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
