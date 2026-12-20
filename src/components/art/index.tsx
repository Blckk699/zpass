// Design v3 objects: a coin, a shield, a padlock, a ticket stack and the tilted hero pass. All drawn here in
// SVG/CSS (no image files, no external hosts). Decorative by default (aria-hidden); pass `label` to expose one.
// Art v2: every object has one light (top-left), an extruded side, a bevel and a specular highlight, so they read as
// the same material family wherever they land. Landing-only scenes live in ./landing.tsx.
import { useId, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

type ArtProps = { className?: string; label?: string };

function Svg({ viewBox, className, label, children }: ArtProps & { viewBox: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      className={cx("zp-art", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {children}
    </svg>
  );
}

const TONES = {
  gold: { face: ["#FFE89A", "#F4B728", "#D2900A"], well: ["#E9A91C", "#FFD45E"], edge: ["#C98A00", "#7A5000"], ring: "#9C6A00", glyph: "#6B4700", glyphHi: "#FFE9A6", shine: "#FFF6D2" },
  paper: { face: ["#FFFFFF", "#F8F4EA", "#DDD6C3"], well: ["#E9E3D3", "#FFFFFF"], edge: ["#C4BCA6", "#817A66"], ring: "#B0A891", glyph: "#17150F", glyphHi: "#FFFFFF", shine: "#FFFFFF" },
} as const;

const COIN_Z = "M43 33h34v6.5L55.5 60.5H77V68H43v-6.5L64.5 40.5H43z";

/** A thick coin seen from above at an angle: reeded edge, a recessed well and an embossed Z. */
export function Coin({ tone = "gold", className, label }: ArtProps & { tone?: keyof typeof TONES }) {
  const id = useId();
  const c = TONES[tone];
  return (
    <Svg viewBox="0 0 120 112" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}f`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={c.face[0]} />
          <stop offset="0.5" stopColor={c.face[1]} />
          <stop offset="1" stopColor={c.face[2]} />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={c.well[0]} />
          <stop offset="1" stopColor={c.well[1]} />
        </linearGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c.edge[0]} />
          <stop offset="0.3" stopColor={c.edge[1]} />
          <stop offset="0.62" stopColor={c.edge[0]} />
          <stop offset="1" stopColor={c.edge[1]} />
        </linearGradient>
        <pattern id={`${id}r`} width="5" height="8" patternUnits="userSpaceOnUse">
          <rect width="1.6" height="8" fill="#000" opacity="0.2" />
        </pattern>
        <clipPath id={`${id}c`}><path d="M6 50v14c0 24.3 24.2 44 54 44s54-19.7 54-44V50z" /></clipPath>
      </defs>
      <path d="M6 50v14c0 24.3 24.2 44 54 44s54-19.7 54-44V50z" fill={`url(#${id}e)`} />
      <g clipPath={`url(#${id}c)`}>
        <rect x="6" y="50" width="108" height="58" fill={`url(#${id}r)`} />
        <path d="M6 61c0 24.3 24.2 44 54 44s54-19.7 54-44" fill="none" stroke="#000" strokeWidth="5" opacity="0.16" />
      </g>
      <ellipse cx="60" cy="50" rx="54" ry="44" fill={`url(#${id}f)`} />
      <ellipse cx="60" cy="50" rx="52.5" ry="42.5" fill="none" stroke={c.shine} strokeWidth="1.5" opacity="0.7" />
      <ellipse cx="60" cy="50.5" rx="43" ry="34.5" fill={`url(#${id}w)`} />
      <ellipse cx="60" cy="50.5" rx="43" ry="34.5" fill="none" stroke={c.ring} strokeWidth="1.5" opacity="0.5" />
      <path d="M19.5 42c5-15 21-25.5 40.5-25.5" fill="none" stroke={c.ring} strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
      <path d={COIN_Z} transform="translate(1.2 1.8)" fill={c.glyphHi} opacity="0.75" />
      <path d={COIN_Z} fill={c.glyph} />
      <path d="M15 37c7-14.5 22-23.5 41-24.5" fill="none" stroke={c.shine} strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <ellipse cx="88" cy="24" rx="5" ry="2.6" transform="rotate(32 88 24)" fill={c.shine} opacity="0.8" />
    </Svg>
  );
}

const SHIELD = "M60 6l46 16v34c0 30-19 52-46 62C33 108 14 86 14 56V22z";
const SHIELD_IN = "M60 17l36 12.5V56c0 23.5-14.5 41-36 49.5C38.5 97 24 79.5 24 56V29.5z";

/** A bevelled shield with a check: "shielded". Two-tone face, a raised inner plate and an embossed tick. */
export function Shield({ tone = "green", className, label }: ArtProps & { tone?: "green" | "gold" }) {
  const id = useId();
  const t =
    tone === "green"
      ? { side: "#052E1E", a: "#46B985", b: "#0B5236", in1: "#1A8257", in2: "#0A4A31", rim: "#8FE3B7", mark: "#F4B728", markLo: "#06311F", markHi: "#FFE08A" }
      : { side: "#7A5000", a: "#FFE89A", b: "#D2900A", in1: "#F9C440", in2: "#E0A010", rim: "#FFF6D2", mark: "#17150F", markLo: "#B87C00", markHi: "#4A453A" };
  return (
    <Svg viewBox="0 0 124 132" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}s`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor={t.a} />
          <stop offset="1" stopColor={t.b} />
        </linearGradient>
        <linearGradient id={`${id}i`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.in1} />
          <stop offset="1" stopColor={t.in2} />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={SHIELD_IN} /></clipPath>
      </defs>
      <path d={SHIELD} transform="translate(6 10)" fill={t.side} />
      <path d={SHIELD} transform="translate(3 5)" fill={t.side} />
      <path d={SHIELD} fill={`url(#${id}s)`} />
      <path d={SHIELD} fill="none" stroke={t.rim} strokeWidth="1.5" opacity="0.55" />
      <path d={SHIELD_IN} fill={`url(#${id}i)`} />
      <g clipPath={`url(#${id}c)`}>
        <path d="M60 10v100h50V10z" fill="#000" opacity="0.14" />
        <path d="M10 14l70 0-52 96H10z" fill="#fff" opacity="0.07" />
      </g>
      <path d={SHIELD_IN} fill="none" stroke="#000" strokeWidth="1.5" opacity="0.22" />
      <path d="M41 62l14 14 25-28" transform="translate(1.5 3)" fill="none" stroke={t.markLo} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      <path d="M41 62l14 14 25-28" fill="none" stroke={t.mark} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M41.5 60.5l13.5 13.5 24-27" fill="none" stroke={t.markHi} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      <path d="M22 28.5l32-11.2" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.5" />
      <path d="M20 36v14" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.28" />
    </Svg>
  );
}

const LOCK_TONES = {
  gold: { side: "#7A5000", body: ["#FFE89A", "#F4B728", "#D2900A"], plate: "#E0A010", hole: "#17150F", hi: "#FFF6D2", metal: ["#FFFFFF", "#D8D2C2", "#8F8873"] },
  ink: { side: "#000000", body: ["#4A453A", "#211E18", "#0D0C09"], plate: "#17150F", hole: "#F4B728", hi: "#8A8474", metal: ["#FFFFFF", "#EDE7D8", "#A9A393"] },
} as const;

/** An open padlock: access that a pass unlocks. Steel shackle swung open, a thick body and a keyhole plate. */
export function Padlock({ tone = "gold", className, label }: ArtProps & { tone?: keyof typeof LOCK_TONES }) {
  const id = useId();
  const c = LOCK_TONES[tone];
  return (
    <Svg viewBox="0 0 150 170" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.body[0]} />
          <stop offset="0.55" stopColor={c.body[1]} />
          <stop offset="1" stopColor={c.body[2]} />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c.metal[1]} />
          <stop offset="0.35" stopColor={c.metal[0]} />
          <stop offset="1" stopColor={c.metal[2]} />
        </linearGradient>
      </defs>
      <g transform="rotate(-8 75 85)">
        <path d="M52 76V44a26 26 0 0152 0v6" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="15" strokeLinecap="round" transform="translate(5 5)" />
        <path d="M52 76V44a26 26 0 0152 0v6" fill="none" stroke={`url(#${id}m)`} strokeWidth="15" strokeLinecap="round" />
        <path d="M48.5 70V44a29.5 29.5 0 0129.5-29.5" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        <rect x="35" y="79" width="96" height="80" rx="20" fill={c.side} />
        <rect x="30" y="74" width="96" height="80" rx="20" fill={c.side} />
        <rect x="26" y="70" width="96" height="80" rx="20" fill={`url(#${id}b)`} />
        <rect x="27" y="71" width="94" height="78" rx="19" fill="none" stroke={c.hi} strokeWidth="1.5" opacity="0.6" />
        <rect x="26" y="70" width="96" height="14" rx="7" fill="#fff" opacity="0.14" />
        <circle cx="74" cy="110" r="21" fill={c.plate} opacity="0.55" />
        <circle cx="74" cy="110" r="21" fill="none" stroke={c.hi} strokeWidth="1.5" opacity="0.4" />
        <circle cx="74" cy="104" r="8.5" fill={c.hole} />
        <path d="M70.5 108h7l2.8 17h-12.6z" fill={c.hole} />
        <path d="M39 88c3-6 9-9.5 17-9.5" fill="none" stroke={c.hi} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
        <circle cx="38" cy="97" r="2" fill={c.hi} opacity="0.8" />
      </g>
    </Svg>
  );
}

/** A QR-looking module pattern (not a real code): three finder eyes and a fixed scatter. One path on a 21 grid. */
export function qrPath(): string {
  const n = 21;
  const cells: string[] = [];
  const finder = (x: number, y: number) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  let seed = 0x2f6e2b1;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if (finder(x, y)) continue;
      // timing rows and an alignment square, like a real version-1/2 code
      const timing = (x === 6 || y === 6) && (x + y) % 2 === 0;
      const align = x >= 14 && x <= 18 && y >= 14 && y <= 18;
      if (align) {
        if (x === 14 || x === 18 || y === 14 || y === 18 || (x === 16 && y === 16)) cells.push(`M${x} ${y}h1v1h-1z`);
        continue;
      }
      if (timing || (seed >> 16) % 5 < 2) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  const eye = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return `${eye(0, 0)}${eye(14, 0)}${eye(0, 14)}${cells.join("")}`;
}

/** Ticket outline, 200 × 112, with a notch at each end of the perforation (x = 140). */
export const TICKET = "M18 0H131a9 9 0 0018 0H182a18 18 0 0118 18V94a18 18 0 01-18 18H149a9 9 0 00-18 0H18A18 18 0 010 94V18A18 18 0 0118 0z";

/** Three stacked tickets: paper, gold and an ink one on top with a perforation, a stub and a QR. */
export function TicketStack({ className, label }: ArtProps) {
  const id = useId();
  return (
    <Svg viewBox="0 0 250 200" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4D483C" />
          <stop offset="0.5" stopColor="#25221B" />
          <stop offset="1" stopColor="#12110D" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="0.6" stopColor="#F4B728" />
          <stop offset="1" stopColor="#D2900A" />
        </linearGradient>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E5DFCF" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={TICKET} /></clipPath>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      <g transform="translate(40 76) rotate(11 100 56)">
        <path d={TICKET} transform="translate(2 8)" fill="#000" opacity="0.35" filter={`url(#${id}b)`} />
        <path d={TICKET} fill={`url(#${id}p)`} />
        <path d="M140 12v88" stroke="#857F6E" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
        <rect x="156" y="70" width="28" height="6" rx="3" fill="#C9C2AE" />
        <rect x="156" y="82" width="18" height="6" rx="3" fill="#C9C2AE" />
      </g>
      <g transform="translate(28 56) rotate(1 100 56)">
        <path d={TICKET} transform="translate(2 8)" fill="#000" opacity="0.4" filter={`url(#${id}b)`} />
        <path d={TICKET} fill={`url(#${id}g)`} />
        <path d="M140 12v88" stroke="#7A5000" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" opacity="0.6" />
        <rect x="156" y="78" width="28" height="6" rx="3" fill="#7A5000" opacity="0.45" />
        <rect x="156" y="90" width="18" height="6" rx="3" fill="#7A5000" opacity="0.45" />
      </g>
      <g transform="translate(12 32) rotate(-10 100 56)">
        <path d={TICKET} transform="translate(4 12)" fill="#000" opacity="0.55" filter={`url(#${id}b)`} />
        <path d={TICKET} transform="translate(1.5 3)" fill="#000" />
        <path d={TICKET} fill={`url(#${id}t)`} />
        <g clipPath={`url(#${id}c)`}>
          <rect x="-40" y="-20" width="300" height="160" fill={`url(#${id}h)`} transform="rotate(18 100 56)" />
          <path d="M92 150L150 -30" stroke="#F4B728" strokeWidth="26" opacity="0.07" />
        </g>
        <path d={TICKET} fill="none" stroke="#F8F5EC" strokeOpacity="0.22" strokeWidth="1.2" />
        <path d="M140 12v88" stroke="#F8F5EC" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
        <rect x="20" y="20" width="16" height="16" rx="5" fill="#F4B728" />
        <path d="M24.5 24.5h7l-7 7h7" fill="none" stroke="#17150F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="42" y="24" width="40" height="7" rx="3.5" fill="#F8F5EC" opacity="0.35" />
        <rect x="20" y="48" width="88" height="11" rx="5.5" fill="#F8F5EC" />
        <rect x="20" y="66" width="62" height="7" rx="3.5" fill="#F8F5EC" opacity="0.4" />
        <rect x="20" y="86" width="44" height="12" rx="6" fill="#62CC97" opacity="0.22" />
        <circle cx="28" cy="92" r="2.5" fill="#62CC97" />
        <rect x="34" y="89.5" width="24" height="5" rx="2.5" fill="#62CC97" />
        <rect x="72" y="86" width="12" height="12" rx="3" fill="#F8F5EC" opacity="0.16" />
        <rect x="88" y="86" width="12" height="12" rx="3" fill="#F8F5EC" opacity="0.16" />
        <rect x="104" y="86" width="12" height="12" rx="3" fill="#F4B728" />
        <rect x="151" y="24" width="40" height="40" rx="6" fill="#FAF7F0" />
        <path d={qrPath()} transform="translate(154.5 27.5) scale(1.5714)" fill="#17150F" fillRule="evenodd" shapeRendering="crispEdges" />
        <rect x="153" y="74" width="36" height="5" rx="2.5" fill="#F8F5EC" opacity="0.4" />
        <rect x="153" y="84" width="24" height="5" rx="2.5" fill="#F4B728" />
      </g>
    </Svg>
  );
}

/** A small stack of coins, for the fundraiser block. */
export function CoinStack({ className, label }: ArtProps) {
  return (
    <span className={cx("block", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="block pt-[46%]" />
      <Coin className="!absolute bottom-0 left-[6%] !w-[46%]" />
      <Coin className="!absolute bottom-[9.5%] left-[7.5%] !w-[46%]" />
      <Coin className="!absolute bottom-[19%] left-[9%] !w-[46%]" />
      <Coin className="!absolute bottom-[2%] left-[50%] !w-[42%]" />
      <Coin className="!absolute bottom-[11%] left-[52%] !w-[42%]" />
      <Coin tone="paper" className="!absolute bottom-[39%] left-[4%] !w-[46%] -rotate-6" />
    </span>
  );
}


/** The Ticket Z path on a 32 box: two ticket stubs joined by a diagonal. Shared with icon.svg, apple-icon and opengraph-image. */
export const MARK_Z = "M5.5 3.5H26.5a2.5 2.5 0 012.5 2.5V10.5L13 22H26.5a2.5 2.5 0 012.5 2.5V26a2.5 2.5 0 01-2.5 2.5H5.5A2.5 2.5 0 013 26V21.5L19 10H5.5A2.5 2.5 0 013 7.5V6a2.5 2.5 0 012.5-2.5z";
/** Perforation ticks, one on each stub. */
export const MARK_PERF = "M8.6 5.6v2.3M23.4 24.1v2.3";
/** Notch bites: [cx, cy, r] on the outer edge of each stub. */
export const MARK_NOTCHES = [[3, 6.75, 2.3], [29, 25.25, 2.3]] as const;

/** Logo mark "Ticket Z": takes the text colour (ink on light, cream on dark), perforation ticks stay gold. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
        <rect width="32" height="32" fill="#fff" />
        {MARK_NOTCHES.map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} fill="#000" />)}
      </mask>
      <path transform="scale(1.142857)" d="M7 2h14a5 5 0 015 5v4a3 3 0 000 6v4a5 5 0 01-5 5H7a5 5 0 01-5-5v-4a3 3 0 000-6V7a5 5 0 015-5z" fill="#F4B728" />
      <g transform="translate(6.5 6.5) scale(.6)">
        <path mask={`url(#${id})`} d={MARK_Z} fill="#17150F" />
        <path d={MARK_PERF} stroke="#F4B728" strokeWidth="2" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

function PseudoQr({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 21 21" className={className} aria-hidden focusable="false" shapeRendering="crispEdges">
      <path d={qrPath()} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** The hero object: a tilted ink pass with a perforation, a stub, a coin and a shield around it. */
export function Ticket3D({
  kind,
  title,
  meta,
  yours,
  paid,
  number,
  label,
  className,
}: {
  kind: string;
  title: string;
  meta: string;
  yours: string;
  paid: string;
  /** Four groups; the last one is lit. */
  number: [string, string, string, string];
  label: string;
  className?: string;
}) {
  return (
    <div className={cx("zp-ticket3d", className)} role="img" aria-label={label}>
      <div className="zp-ticket3d__tilt" aria-hidden>
        <div className="zp-ticket3d__back" />
        <div className="zp-ticket3d__card">
          <div>
            <div className="zp-ticket3d__kind">
              <span>{kind}</span>
              <LogoMark className="h-6 w-6" />
            </div>
            <p className="zp-ticket3d__title mt-3">{title}</p>
            <p className="zp-ticket3d__meta">{meta}</p>
          </div>
          <div className="zp-ticket3d__perf" />
          <div className="zp-ticket3d__stub">
            <div>
              <span className="zp-ticket3d__yours"><i />{yours}</span>
              <span className="zp-ticket3d__no">{number.slice(0, 3).join(" ")} <b>{number[3]}</b></span>
              <span className="zp-ticket3d__paid">{paid}</span>
            </div>
            <PseudoQr className="zp-ticket3d__qr" />
          </div>
        </div>
        <Coin tone="paper" className="zp-ticket3d__coin" />
        <Shield className="zp-ticket3d__shield" />
      </div>
    </div>
  );
}
