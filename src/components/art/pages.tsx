// Art v3, app pages: payment state emblems, the QR plate frame, the checker's admit/deny art, and the header
// pieces used on /p, /my, /gift and the rest. Rendered like product shots: one key light from the top-left,
// a bevelled rim with a lit and a shaded side, real thickness with reflected light underneath, raised glyphs with
// a cast shadow and a rim light, ambient occlusion where an object meets the ground and a soft wide shadow.
// Decorative only (aria-hidden). Motion lives in ./pages.css and is off under prefers-reduced-motion, where every
// piece rests in its final pose.
import { useId, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { Coin, Shield, TICKET, qrPath } from "./index";
import "./pages.css";

type P = { className?: string };

function Wrap({ name, className, children }: P & { name: string; children: ReactNode }) {
  return (
    <span className={cx("zp-pa", `zp-pa--${name}`, className)} aria-hidden>
      {children}
    </span>
  );
}

const STAR = "M20 2c1.2 10.5 5.5 16.8 18 18-12.5 1.2-16.8 7.5-18 18-1.2-10.5-5.5-16.8-18-18 12.5-1.2 16.8-7.5 18-18z";

/** A four-point glint with a soft core, for the payoff moments. */
function Spark({ className, tone = "gold" }: P & { tone?: "gold" | "white" | "green" }) {
  const id = useId();
  const c = { gold: ["#FFF6D2", "#F4B728"], white: ["#FFFFFF", "#F8F5EC"], green: ["#E6FFF1", "#62CC97"] }[tone];
  return (
    <svg viewBox="0 0 40 40" className={cx("zp-pa__spark", className)} focusable="false">
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="0.45" stopColor={c[1]} />
          <stop offset="1" stopColor={c[1]} stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <path d={STAR} fill={`url(#${id})`} />
      <circle cx="20" cy="20" r="3" fill="#fff" opacity="0.9" />
    </svg>
  );
}

/** Shared filters: a fine paper/metal grain and blurs for cast shadows and ambient occlusion. */
function Fx({ id }: { id: string }) {
  return (
    <>
      <filter id={`${id}n`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n" />
        <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0" />
      </filter>
      <filter id={`${id}soft`} x="-40%" y="-200%" width="180%" height="500%"><feGaussianBlur stdDeviation="6" /></filter>
      <filter id={`${id}ao`} x="-40%" y="-200%" width="180%" height="500%"><feGaussianBlur stdDeviation="1.6" /></filter>
      <filter id={`${id}gs`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8" /></filter>
    </>
  );
}

type DiscTone = "green" | "cream-green" | "cream-red" | "amber";
/** face: radial stops (hot spot → body → shadow side); rim: bevel lit → shaded; side: thickness with bounce light. */
const DISC: Record<DiscTone, { face: [string, string, string]; rim: [string, string, string]; side: [string, string, string]; glyph: [string, string]; cast: string; hi: string }> = {
  green: { face: ["#8BE8B8", "#2FA56B", "#0F5C35"], rim: ["#D4FBE6", "#3DB979", "#0A4426"], side: ["#04301A", "#0E5A33", "#3E9E6C"], glyph: ["#FFFFFF", "#E3F5EA"], cast: "#03261A", hi: "#F2FFF7" },
  "cream-green": { face: ["#FFFFFF", "#F4F7F1", "#D2E2D7"], rim: ["#FFFFFF", "#E3ECE4", "#A9BFB0"], side: ["#5F7A69", "#93AE9C", "#DCE9E0"], glyph: ["#1D8A52", "#0E5C34"], cast: "#0A3B22", hi: "#FFFFFF" },
  "cream-red": { face: ["#FFFFFF", "#F8F2EF", "#E3CFCA"], rim: ["#FFFFFF", "#EEE1DD", "#C1A39C"], side: ["#7D5B54", "#AD8C85", "#EADBD7"], glyph: ["#D0342B", "#9C1D16"], cast: "#4A0D09", hi: "#FFFFFF" },
  amber: { face: ["#FFE3B8", "#F29A3E", "#B45A10"], rim: ["#FFF1DE", "#F0A050", "#8A420A"], side: ["#5A2A04", "#8F4A0C", "#D9883A"], glyph: ["#2A1704", "#3D2208"], cast: "#3A1C03", hi: "#FFF6E8" },
};
const GLYPH = {
  check: "M37 49l11 11 21-24",
  cross: "M40 34.5l24 24M64 34.5l-24 24",
  bang: "M52 31v17",
} as const;

/** A minted disc: bevelled rim, thick edge, raised glyph, specular bloom and grain. 104 × 112, sits on y = 104. */
function Disc({ tone, glyph, className, sweep }: P & { tone: DiscTone; glyph: keyof typeof GLYPH; sweep?: boolean }) {
  const id = useId();
  const c = DISC[tone];
  return (
    <svg viewBox="0 0 104 112" className={cx("zp-pa__disc", className)} focusable="false">
      <defs>
        <Fx id={id} />
        <radialGradient id={`${id}f`} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor={c.face[0]} />
          <stop offset="0.5" stopColor={c.face[1]} />
          <stop offset="1" stopColor={c.face[2]} />
        </radialGradient>
        <linearGradient id={`${id}r`} x1="0.18" y1="0.05" x2="0.8" y2="0.98">
          <stop offset="0" stopColor={c.rim[0]} />
          <stop offset="0.45" stopColor={c.rim[1]} />
          <stop offset="1" stopColor={c.rim[2]} />
        </linearGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c.side[0]} />
          <stop offset="0.3" stopColor={c.side[1]} />
          <stop offset="0.62" stopColor={c.side[0]} />
          <stop offset="0.86" stopColor={c.side[2]} />
          <stop offset="1" stopColor={c.side[0]} />
        </linearGradient>
        <radialGradient id={`${id}b`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="68">
          <stop offset="0" stopColor={c.glyph[0]} />
          <stop offset="1" stopColor={c.glyph[1]} />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}c`}><circle cx="52" cy="48" r="44" /></clipPath>
      </defs>
      {/* wide soft shadow, then tight contact occlusion */}
      <ellipse cx="56" cy="104" rx="40" ry="6" fill={c.cast} opacity="0.32" filter={`url(#${id}soft)`} />
      <ellipse cx="53" cy="102.5" rx="30" ry="2.6" fill="#000" opacity="0.4" filter={`url(#${id}ao)`} />
      {/* thickness */}
      <path d="M8 48v8a44 44 0 0088 0v-8z" fill={`url(#${id}e)`} />
      <path d="M8.6 55a44 44 0 0086.8 0" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="1" />
      {/* bevelled rim and recessed face */}
      <circle cx="52" cy="48" r="44" fill={`url(#${id}r)`} />
      <circle cx="52" cy="48" r="43.4" fill="none" stroke={c.hi} strokeOpacity="0.55" strokeWidth="1.2" />
      <circle cx="52" cy="48.8" r="36.5" fill="#000" opacity="0.2" filter={`url(#${id}gs)`} />
      <circle cx="52" cy="48" r="36" fill={`url(#${id}f)`} />
      <path d="M22.5 57a31 31 0 0059 0" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.4" strokeLinecap="round" />
      <g clipPath={`url(#${id}c)`}>
        <rect width="104" height="104" filter={`url(#${id}n)`} />
        {sweep && <g transform="rotate(22 52 48)"><rect className="zp-pa__sweep" x="-44" y="-20" width="30" height="140" fill={`url(#${id}s)`} /></g>}
      </g>
      {/* raised glyph: soft cast shadow, body, top rim light */}
      <path d={GLYPH[glyph]} transform="translate(1.5 3.5)" fill="none" stroke={c.cast} strokeOpacity="0.45" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}gs)`} />
      <g className="zp-pa__glyph">
        <path d={GLYPH[glyph]} fill="none" stroke={`url(#${id}g)`} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        {glyph === "bang" && <circle cx="52" cy="62.5" r="6" fill={`url(#${id}g)`} />}
        <path d={GLYPH[glyph]} transform="translate(-0.6 -1.8)" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* specular bloom and a crisp glint on the rim */}
      <ellipse cx="33" cy="27" rx="17" ry="10" transform="rotate(-35 33 27)" fill={`url(#${id}b)`} />
      <path d="M14.5 36c4.5-13 15.5-22.5 30-25" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Hourglass for an expired quote: turned ink caps, a glass body with refraction, the gold sand run out. */
function Hourglass({ className }: P) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 124" className={className} focusable="false">
      <defs>
        <Fx id={id} />
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2A2720" />
          <stop offset="0.25" stopColor="#6A6454" />
          <stop offset="0.5" stopColor="#2A2720" />
          <stop offset="0.85" stopColor="#4A453A" />
          <stop offset="1" stopColor="#12110D" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="0.75" stopColor="#E8E2D2" stopOpacity="0.2" />
          <stop offset="1" stopColor="#8E8877" stopOpacity="0.45" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.4" cy="0.2" r="0.9">
          <stop offset="0" stopColor="#FFE89A" />
          <stop offset="0.55" stopColor="#F4B728" />
          <stop offset="1" stopColor="#B87C00" />
        </radialGradient>
      </defs>
      <ellipse cx="53" cy="117" rx="36" ry="5" fill="#000" opacity="0.28" filter={`url(#${id}soft)`} />
      <ellipse cx="50" cy="115.5" rx="28" ry="2.2" fill="#000" opacity="0.45" filter={`url(#${id}ao)`} />
      <path d="M27 18h46c0 22-17 30-17 44s17 22 17 44H27c0-22 17-30 17-44S27 40 27 18z" fill={`url(#${id}g)`} />
      <path d="M34 104c1-10 7.5-16 16-20.5 8.5 4.5 15 10.5 16 20.5z" fill={`url(#${id}s)`} />
      <path d="M40 98c2-5 5-8.5 9-10.5" fill="none" stroke="#FFF6D2" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
      <path d="M27 18h46c0 22-17 30-17 44s17 22 17 44H27c0-22 17-30 17-44S27 40 27 18z" fill="none" stroke="#B9B3A3" strokeWidth="1.2" />
      <path d="M32 24c1 9 4.5 15 9 19.5M59 76c3 4 7 10 8 22" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      {[8, 102].map((y) => (
        <g key={y}>
          <rect x="17" y={y + 4} width="66" height="12" rx="6" fill="#0A0907" />
          <rect x="17" y={y} width="66" height="12" rx="6" fill={`url(#${id}c)`} />
          <rect x="22" y={y + 2} width="40" height="2.4" rx="1.2" fill="#fff" opacity="0.35" />
        </g>
      ))}
    </svg>
  );
}

export type PayPhase = "awaiting" | "seen" | "paid" | "underpaid" | "expired";

/** The status emblem above the /pay title. Each phase has its own motion; "paid" is the payoff moment. */
export function PayStateArt({ phase, className }: P & { phase: PayPhase }) {
  if (phase === "paid")
    return (
      <Wrap name="paid" className={className}>
        <i className="zp-pa__halo" />
        <i className="zp-pa__ring" />
        <i className="zp-pa__ring zp-pa__ring--2" />
        <Disc tone="green" glyph="check" sweep />
        <Spark className="zp-pa__s1" />
        <Spark className="zp-pa__s2" tone="white" />
        <Spark className="zp-pa__s3" tone="green" />
      </Wrap>
    );
  if (phase === "expired")
    return (
      <Wrap name="expired" className={className}>
        <Hourglass className="zp-pa__glass" />
      </Wrap>
    );
  return (
    <Wrap name={phase} className={className}>
      <i className="zp-pa__halo" />
      <i className="zp-pa__shadow" />
      {phase === "seen" && (
        <>
          <i className="zp-pa__ping" />
          <i className="zp-pa__ping zp-pa__ping--2" />
        </>
      )}
      <span className="zp-pa__float"><Coin className="zp-pa__coin" /></span>
      {phase === "seen" && <Disc tone="green" glyph="check" className="zp-pa__badge" />}
      {phase === "underpaid" && <Disc tone="amber" glyph="bang" className="zp-pa__badge" />}
    </Wrap>
  );
}

/** Frames a QR plate: a raised paper edge, gold scanner corners and, while live, a slow light sweep. */
export function QrFrame({ live = true, children, className }: P & { live?: boolean; children: ReactNode }) {
  return (
    <div className={cx("zp-qrf", live && "is-live", className)}>
      {children}
      <span className="zp-qrf__corners" aria-hidden>
        <i /><i /><i /><i />
      </span>
      {live && (
        <span className="zp-qrf__clip" aria-hidden>
          <span className="zp-qrf__sweep" />
        </span>
      )}
    </div>
  );
}

type TicketTone = "gold" | "ink" | "void";
const TICKET_TONES: Record<TicketTone, { face: [string, string, string]; side: [string, string]; ink: string; perfLo: string; perfHi: string; plate: string; hi: number }> = {
  gold: { face: ["#FFEDB0", "#F4B728", "#C98A00"], side: ["#6B4700", "#A87400"], ink: "#4A3200", perfLo: "#8A5E00", perfHi: "#FFF1C2", plate: "#FFFBEE", hi: 0.7 },
  ink: { face: ["#5A5446", "#25221B", "#0E0D0A"], side: ["#000000", "#2A271F"], ink: "#F8F5EC", perfLo: "#000000", perfHi: "#8A8474", plate: "#FAF7F0", hi: 0.22 },
  void: { face: ["#FFFFFF", "#EFE9DE", "#CFC6B3"], side: ["#7D7563", "#B4AC98"], ink: "#4A453A", perfLo: "#9B937F", perfHi: "#FFFFFF", plate: "#FFFFFF", hi: 0.8 },
};

/** A pass ticket (200 × 112 in a padded box) with thickness, an embossed perforation, a stub and a QR. */
function PassTicket({ tone, className, children }: P & { tone: TicketTone; children?: ReactNode }) {
  const id = useId();
  const f = TICKET_TONES[tone];
  return (
    <svg viewBox="-8 -6 218 136" className={className} focusable="false">
      <defs>
        <Fx id={id} />
        <radialGradient id={`${id}t`} cx="0.22" cy="0.1" r="1.15" gradientTransform="translate(0.1 0) scale(0.8 1)">
          <stop offset="0" stopColor={f.face[0]} />
          <stop offset="0.5" stopColor={f.face[1]} />
          <stop offset="1" stopColor={f.face[2]} />
        </radialGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={f.side[0]} />
          <stop offset="0.7" stopColor={f.side[1]} />
          <stop offset="1" stopColor={f.side[0]} />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity={tone === "ink" ? 0.14 : 0.45} />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}q`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor={f.plate} />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={TICKET} /></clipPath>
      </defs>
      <path d={TICKET} transform="translate(4 12)" fill="#000" opacity="0.3" filter={`url(#${id}soft)`} />
      <path d={TICKET} transform="translate(0 5)" fill={`url(#${id}e)`} />
      <path d={TICKET} fill={`url(#${id}t)`} />
      <g clipPath={`url(#${id}c)`}>
        <rect x="-10" y="-10" width="220" height="132" filter={`url(#${id}n)`} />
        <g transform="rotate(18 100 56)"><rect className="zp-pa__tsweep" x="-70" y="-40" width="52" height="200" fill={`url(#${id}h)`} /></g>
        {/* bevel: lit top edge, shaded bottom edge */}
        <path d="M0 1.2H200" stroke="#fff" strokeOpacity={f.hi} strokeWidth="2.4" />
        <path d="M0 110.8H200" stroke="#000" strokeOpacity="0.22" strokeWidth="2.4" />
      </g>
      {/* embossed perforation */}
      <path d="M141 13v88" stroke={f.perfHi} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="3.5 6.5" strokeLinecap="round" />
      <path d="M140 12v88" stroke={f.perfLo} strokeOpacity="0.6" strokeWidth="2" strokeDasharray="3.5 6.5" strokeLinecap="round" />
      {/* brand chip and two lines of "text" */}
      <rect x="20" y="21" width="18" height="18" rx="5.5" fill="#000" opacity="0.25" filter={`url(#${id}ao)`} />
      <rect x="20" y="20" width="18" height="18" rx="5.5" fill={tone === "gold" ? "#17150F" : "#F4B728"} />
      <path d="M25 25h8l-8 8h8" fill="none" stroke={tone === "gold" ? "#F4B728" : "#17150F"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="20" y="52" width="86" height="10" rx="5" fill={f.ink} opacity="0.82" />
      <rect x="20" y="70" width="58" height="7" rx="3.5" fill={f.ink} opacity="0.32" />
      {/* QR on a raised plate */}
      <rect x="152" y="26" width="38" height="38" rx="6" fill="#000" opacity="0.28" filter={`url(#${id}ao)`} />
      <rect x="151" y="23" width="40" height="40" rx="6.5" fill={`url(#${id}q)`} />
      <path d={qrPath()} transform="translate(155 27) scale(1.5238)" fill="#17150F" fillRule="evenodd" shapeRendering="crispEdges" opacity={tone === "void" ? 0.4 : 0.92} />
      <rect x="153" y="78" width="34" height="5" rx="2.5" fill={f.ink} opacity="0.32" />
      <rect x="153" y="88" width="22" height="5" rx="2.5" fill={tone === "ink" ? "#F4B728" : f.ink} opacity={tone === "ink" ? 1 : 0.5} />
      {children}
    </svg>
  );
}

/** Door checker and /c: admit = the gold pass rises and a big check stamps onto it; deny = a voided pass and a
 * red cross that shakes once. Drawn to sit on the full-bleed green or red signal field. */
export function SignalArt({ kind, className }: P & { kind: "admit" | "deny" }) {
  const id = useId();
  const admit = kind === "admit";
  return (
    <Wrap name={admit ? "admit" : "deny"} className={className}>
      <i className="zp-pa__halo" />
      <span className="zp-pa__ticket">
        <PassTicket tone={admit ? "gold" : "void"}>
          {!admit && (
            <>
              <defs>
                <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#E5484D" />
                  <stop offset="1" stopColor="#9C1D16" />
                </linearGradient>
              </defs>
              <path d="M14 100L186 12" stroke="#4A0D09" strokeOpacity="0.3" strokeWidth="11" strokeLinecap="round" transform="translate(1 3)" />
              <path d="M14 100L186 12" stroke={`url(#${id}v)`} strokeWidth="10" strokeLinecap="round" />
            </>
          )}
        </PassTicket>
      </span>
      {admit && <i className="zp-pa__ring" />}
      <Disc tone={admit ? "cream-green" : "cream-red"} glyph={admit ? "check" : "cross"} sweep={admit} className="zp-pa__stamp" />
      {admit && (
        <>
          <Spark className="zp-pa__s1" />
          <Spark className="zp-pa__s2" tone="white" />
          <Spark className="zp-pa__s3" />
        </>
      )}
    </Wrap>
  );
}

/** A pass on its own: the ticket tilted and floating over its shadow, a shield tucked behind (/p, /my). */
export function PassHeroArt({ className, tone = "ink" }: P & { tone?: "ink" | "gold" }) {
  return (
    <Wrap name="passhero" className={className}>
      <i className="zp-pa__halo" />
      <i className="zp-pa__shadow" />
      <Shield className="zp-pa__shield" />
      <span className="zp-pa__ticket"><PassTicket tone={tone} /></span>
      <Spark className="zp-pa__s1" />
    </Wrap>
  );
}

/** /my empty: a dashed ticket slot waiting and a paper coin hovering over it. */
export function EmptyPassesArt({ className }: P) {
  return (
    <Wrap name="emptypasses" className={className}>
      <i className="zp-pa__halo" />
      <svg viewBox="-8 -6 218 136" className="zp-pa__slot" focusable="false">
        <path d={TICKET} fill="currentColor" fillOpacity="0.05" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="7 8" strokeLinecap="round" />
        <path d="M140 18v76" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="3.5 6.5" strokeLinecap="round" />
      </svg>
      <i className="zp-pa__shadow" />
      <span className="zp-pa__float"><Coin tone="paper" className="zp-pa__coin" /></span>
    </Wrap>
  );
}

/** Gift card: an ink pass tied with a gold satin ribbon and a bow, for /gift send and claim. */
export function GiftCardArt({ className }: P) {
  const id = useId();
  return (
    <Wrap name="gift" className={className}>
      <i className="zp-pa__halo" />
      <span className="zp-pa__ticket">
        <PassTicket tone="ink">
          <defs>
            <linearGradient id={`${id}rv`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#A87400" />
              <stop offset="0.35" stopColor="#FFE9A6" />
              <stop offset="0.6" stopColor="#F4B728" />
              <stop offset="1" stopColor="#9C6A00" />
            </linearGradient>
            <linearGradient id={`${id}rh`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#A87400" />
              <stop offset="0.35" stopColor="#FFE9A6" />
              <stop offset="0.6" stopColor="#F4B728" />
              <stop offset="1" stopColor="#9C6A00" />
            </linearGradient>
            <clipPath id={`${id}c`}><path d={TICKET} /></clipPath>
          </defs>
          <g clipPath={`url(#${id}c)`}>
            <rect x="0" y="50" width="200" height="15" fill="#000" opacity="0.35" transform="translate(0 2)" />
            <rect x="0" y="50" width="200" height="15" fill={`url(#${id}rh)`} />
            <rect x="99" y="0" width="15" height="112" fill="#000" opacity="0.35" transform="translate(2 0)" />
            <rect x="99" y="0" width="15" height="112" fill={`url(#${id}rv)`} />
          </g>
        </PassTicket>
      </span>
      <svg viewBox="0 0 90 70" className="zp-pa__bow" focusable="false">
        <defs>
          <radialGradient id={`${id}b`} cx="0.35" cy="0.3" r="0.9">
            <stop offset="0" stopColor="#FFF1C2" />
            <stop offset="0.45" stopColor="#F4B728" />
            <stop offset="1" stopColor="#9C6A00" />
          </radialGradient>
          <filter id={`${id}s`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter>
        </defs>
        <path d="M45 36C34 16 10 8 8 23s20 18 37 13zM45 36C56 16 80 8 82 23S62 41 45 36z" fill="#000" opacity="0.35" transform="translate(2 5)" filter={`url(#${id}s)`} />
        <path d="M43 38l-14 25M47 38l14 25" stroke="#9C6A00" strokeWidth="9" strokeLinecap="round" />
        <path d="M43 38l-14 25M47 38l14 25" stroke="#F4B728" strokeWidth="6" strokeLinecap="round" />
        <path d="M45 36C34 16 10 8 8 23s20 18 37 13z" fill={`url(#${id}b)`} />
        <path d="M45 36C56 16 80 8 82 23S62 41 45 36z" fill={`url(#${id}b)`} />
        <path d="M45 36c-7-8-15-14-24-15M45 36c7-8 15-14 24-15" fill="none" stroke="#7A5000" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="45" cy="36" r="9" fill="#9C6A00" />
        <circle cx="45" cy="35" r="8.5" fill={`url(#${id}b)`} />
        <path d="M14 18c3-4 9-5 14-2M66 13c4-1 8 0 11 3" fill="none" stroke="#FFF6D2" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <circle cx="42" cy="32" r="2.4" fill="#FFF6D2" opacity="0.9" />
      </svg>
      <Spark className="zp-pa__s1" />
      <Spark className="zp-pa__s2" tone="white" />
    </Wrap>
  );
}
