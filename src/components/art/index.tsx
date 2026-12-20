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

// Art v3 coin: a product render in SVG. Light from the top-left: a bevelled rim (lit outside, shaded inner wall),
// a satin field, an embossed Z (shadow below-right, catch light above-left, its own metal gradient), a reeded edge
// whose ridges fade toward the silhouette, ambient occlusion under the lip and cool reflected light on the lower edge.
// Every coin shares one perspective (rx 54, ry 44): stacks and loose coins read as the same object.
const TONES = {
  gold: {
    edge: ["#5C3D00", "#B07A08", "#F2C14E", "#C98E17", "#7A5200", "#9A7B45", "#5C3D00"],
    rim: ["#FFF3C4", "#F4C24A", "#B47A04"],
    top: ["#FFE7A0", "#F5C343", "#E5A722", "#F8CD5C", "#C88A06"],
    wall: ["#8F6000", "#E2A42A", "#FFE6A0"],
    field: ["#EDB43A", "#D99B17", "#F2BE4C", "#C98A0A"],
    glyph: ["#FFEBAD", "#F2BC3E", "#C98A06"],
    glyphLo: "#5E3F00",
    glyphHi: "#FFF7D6",
    spec: "#FFFBEA",
  },
  paper: {
    edge: ["#55524C", "#9E9A90", "#F2F0EA", "#B9B5AC", "#6F6C66", "#8C96A0", "#4E4B46"],
    rim: ["#FFFFFF", "#E6E3DC", "#9A958A"],
    top: ["#FFFFFF", "#F1EFEA", "#DCD8CE", "#F7F6F2", "#BEB9AD"],
    wall: ["#8E897E", "#DCD8CF", "#FFFFFF"],
    field: ["#EFEDE7", "#DEDAD1", "#F6F5F1", "#CFCAC0"],
    glyph: ["#3A372F", "#211E18", "#0D0C09"],
    glyphLo: "#000000",
    glyphHi: "#FFFFFF",
    spec: "#FFFFFF",
  },
} as const;

/** A slimmer Z, drawn flat and foreshortened into the coin's plane by the caller. */
const COIN_Z = "M45.5 36h29v5.4L54.6 60.6H74.5V66h-29v-5.4L65.4 41.4H45.5z";
const COIN_EDGE = "M6 50v12c0 24.3 24.2 44 54 44s54-19.7 54-44V50z";

function stops(colors: readonly string[]) {
  return colors.map((c, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />);
}

/** A thick coin seen from above at an angle: reeded edge, bevelled rim, a satin well and an embossed Z. */
export function Coin({ tone = "gold", className, label }: ArtProps & { tone?: keyof typeof TONES }) {
  const id = useId();
  const c = TONES[tone];
  const u = (k: string) => `url(#${id}${k})`;
  return (
    <Svg viewBox="0 0 120 112" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">{stops(c.edge)}</linearGradient>
        <linearGradient id={`${id}ev`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.35" />
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
          <stop offset="0.85" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id={`${id}rf`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.22" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.78" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}rm`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="112">
          <rect x="6" y="50" width="108" height="60" fill={u("rf")} />
        </mask>
        <pattern id={`${id}r`} width="3.2" height="8" patternUnits="userSpaceOnUse">
          <rect width="1.1" height="8" fill="#000" opacity="0.28" />
          <rect x="1.1" width="0.7" height="8" fill="#fff" opacity="0.22" />
        </pattern>
        <clipPath id={`${id}c`}><path d={COIN_EDGE} /></clipPath>
        <linearGradient id={`${id}rim`} x1="0.2" y1="0" x2="0.75" y2="1">{stops(c.rim)}</linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0.1" x2="1" y2="0.9">{stops(c.top)}</linearGradient>
        <linearGradient id={`${id}w`} x1="0.25" y1="0" x2="0.7" y2="1">{stops(c.wall)}</linearGradient>
        <linearGradient id={`${id}f`} x1="0.1" y1="0" x2="0.9" y2="1">{stops(c.field)}</linearGradient>
        <radialGradient id={`${id}fh`} cx="0.36" cy="0.3" r="0.55">
          <stop offset="0" stopColor={c.spec} stopOpacity="0.55" />
          <stop offset="1" stopColor={c.spec} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}z`} x1="0" y1="0" x2="0.8" y2="1">{stops(c.glyph)}</linearGradient>
        <filter id={`${id}zb`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.9" /></filter>
        <filter id={`${id}sb`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      {/* edge: metal falloff across, reeding that fades at the silhouette, occlusion under the lip, bounce at the foot */}
      <path d={COIN_EDGE} fill={u("e")} />
      <g clipPath={u("c")}>
        <rect x="6" y="50" width="108" height="60" fill={u("r")} mask={u("rm")} />
        <rect x="6" y="50" width="108" height="58" fill={u("ev")} />
        <path d="M14 80c10 15 26.5 24 46 24s36-9 46-24" fill="none" stroke={c.spec} strokeWidth="1.2" strokeLinecap="round" opacity="0.22" />
      </g>
      {/* face: bevel, flat rim, inner wall, satin field */}
      <ellipse cx="60" cy="50" rx="54" ry="44" fill={u("rim")} />
      <ellipse cx="60" cy="50.2" rx="51" ry="41.4" fill={u("t")} />
      <ellipse cx="60" cy="50.5" rx="45.5" ry="37" fill={u("w")} />
      <ellipse cx="60" cy="51" rx="43.4" ry="35.2" fill={u("f")} />
      <ellipse cx="60" cy="51" rx="43.4" ry="35.2" fill={u("fh")} />
      {/* embossed Z, foreshortened into the coin's plane */}
      <g transform="translate(60 51) scale(1 0.86) translate(-60 -51)">
        <path d={COIN_Z} transform="translate(1.4 2)" fill={c.glyphLo} opacity="0.55" filter={u("zb")} />
        <path d={COIN_Z} transform="translate(-0.7 -0.9)" fill={c.glyphHi} opacity="0.85" />
        <path d={COIN_Z} fill={u("z")} />
      </g>
      {/* speculars: a soft bloom on the lit rim, one crisp line, one glint */}
      <ellipse cx="36" cy="22" rx="20" ry="6" transform="rotate(-24 36 22)" fill={c.spec} opacity="0.55" filter={u("sb")} />
      <path d="M12.5 40c6-15.5 23-26.5 44-27.5" fill="none" stroke={c.spec} strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      <path d="M100 78c-6 6-14 10.5-23 13" fill="none" stroke={c.spec} strokeWidth="1.2" strokeLinecap="round" opacity="0.35" />
      <circle cx="31" cy="20.5" r="1.6" fill="#fff" />
    </Svg>
  );
}

/** Offsets for a smooth extrusion: one copy per pixel of depth, so the side reads as a solid wall, not steps. */
const EXTRUDE = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

const SHIELD = "M60 6l46 16v34c0 30-19 52-46 62C33 108 14 86 14 56V22z";
const SHIELD_IN = "M60 17l36 12.5V56c0 23.5-14.5 41-36 49.5C38.5 97 24 79.5 24 56V29.5z";

/** A bevelled shield with a check: "shielded". Two-tone face, a raised inner plate and an embossed tick. */
export function Shield({ tone = "green", className, label }: ArtProps & { tone?: "green" | "gold" }) {
  const id = useId();
  const t =
    tone === "green"
      ? { side: "#052E1E", bounce: "#2E9A69", a: "#46B985", b: "#0B5236", in1: "#1A8257", in2: "#0A4A31", rim: "#8FE3B7", mark: "#F4B728", markLo: "#06311F", markHi: "#FFE08A" }
      : { side: "#7A5000", bounce: "#E0A010", a: "#FFE89A", b: "#D2900A", in1: "#F9C440", in2: "#E0A010", rim: "#FFF6D2", mark: "#17150F", markLo: "#B87C00", markHi: "#4A453A" };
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
        <filter id={`${id}g`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
      </defs>
      {EXTRUDE.map((k) => <path key={k} d={SHIELD} transform={`translate(${k * 0.6} ${k})`} fill={t.side} />)}
      <path d={SHIELD} transform="translate(6 10)" fill="none" stroke={t.bounce} strokeWidth="1.5" opacity="0.45" />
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
      <ellipse cx="40" cy="30" rx="20" ry="7" transform="rotate(-20 40 30)" fill="#FFFFFF" opacity="0.32" filter={`url(#${id}g)`} />
      <path d="M22 28.5l32-11.2" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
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
        <filter id={`${id}s`} x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <g transform="rotate(-8 75 85)">
        <g className="zp-lock__shackle">
        <path d="M52 76V44a26 26 0 0152 0v6" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="15" strokeLinecap="round" transform="translate(5 5)" />
        <path d="M52 76V44a26 26 0 0152 0v6" fill="none" stroke={`url(#${id}m)`} strokeWidth="15" strokeLinecap="round" />
        <path d="M48.5 70V44a29.5 29.5 0 0129.5-29.5" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        </g>
        <rect x="40" y="86" width="96" height="80" rx="22" fill="#000" opacity="0.16" filter={`url(#${id}s)`} />
        {EXTRUDE.slice(1).map((k) => <rect key={k} x={26 + k} y={70 + k} width="96" height="80" rx="20" fill={c.side} />)}
        <rect x="35" y="79" width="96" height="80" rx="20" fill="none" stroke={c.hi} strokeWidth="1.2" opacity="0.28" />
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
        <clipPath id={`${id}q`}><rect x="151" y="24" width="40" height="40" rx="6" /></clipPath>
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
        {[3, 2.25, 1.5, 0.75].map((k) => <path key={k} d={TICKET} transform={`translate(${k / 2} ${k})`} fill={k === 3 ? "#000" : "#0A0907"} />)}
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
        <g clipPath={`url(#${id}q)`}>
          <rect className="zp-ts__scan" x="151" y="20" width="40" height="7" rx="3.5" fill="#62CC97" opacity="0.75" />
        </g>
        <rect x="153" y="74" width="36" height="5" rx="2.5" fill="#F8F5EC" opacity="0.4" />
        <rect x="153" y="84" width="24" height="5" rx="2.5" fill="#F4B728" />
      </g>
    </Svg>
  );
}

/** Two tight stacks of coins with a shared perspective, for the fundraiser block. Each coin sits one edge-height
 *  above the one below, so the stack reads as solid metal; a soft occlusion band darkens every seam. */
export function CoinStack({ className, label }: ArtProps) {
  const left = [0, 1, 2, 3];
  const right = [0, 1];
  return (
    <span className={cx("zp-coinstack block", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="block pt-[66%]" />
      <i className="zp-coinstack__floor" />
      {left.map((k) => (
        <span key={`l${k}`} className="zp-coinstack__coin" style={{ left: "4%", width: "50%", bottom: `${2 + k * 7.6}%`, zIndex: k }}>
          <Coin />
        </span>
      ))}
      {right.map((k) => (
        <span key={`r${k}`} className="zp-coinstack__coin" style={{ left: "47%", width: "46%", bottom: `${k * 7}%`, zIndex: k }}>
          <Coin tone={k === 1 ? "paper" : "gold"} />
        </span>
      ))}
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
