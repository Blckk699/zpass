// Design v3 objects: a coin, a shield, a padlock, a ticket stack and the tilted hero pass. All drawn here in
// SVG/CSS (no image files, no external hosts). Decorative by default (aria-hidden); pass `label` to expose one.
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
  gold: { face: ["#FFE08A", "#F4B728", "#D99A0B"], edge: ["#B87C00", "#8A5C00"], ring: "#B87C00", glyph: "#6B4700", shine: "#FFF3C4" },
  paper: { face: ["#FFFFFF", "#FAF7F0", "#E5DFCF"], edge: ["#BDB59F", "#8F8873"], ring: "#BDB59F", glyph: "#17150F", shine: "#FFFFFF" },
} as const;

/** A thick coin seen from above at an angle. The glyph is a plain Z. */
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
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c.edge[0]} />
          <stop offset="0.5" stopColor={c.edge[1]} />
          <stop offset="1" stopColor={c.edge[0]} />
        </linearGradient>
      </defs>
      <path d="M6 50v14c0 24.3 24.2 44 54 44s54-19.7 54-44V50z" fill={`url(#${id}e)`} />
      <ellipse cx="60" cy="50" rx="54" ry="44" fill={`url(#${id}f)`} />
      <ellipse cx="60" cy="50" rx="43" ry="34.5" fill="none" stroke={c.ring} strokeWidth="2" opacity="0.55" />
      <path d="M43 33h34v6.5L55.5 60.5H77V68H43v-6.5L64.500 40.500H43z" fill={c.glyph} />
      <path d="M17 38c7-14 22-23 41-24" fill="none" stroke={c.shine} strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    </Svg>
  );
}

const SHIELD = "M60 6l46 16v34c0 30-19 52-46 62C33 108 14 86 14 56V22z";

/** A bevelled shield with a check: "shielded". */
export function Shield({ tone = "green", className, label }: ArtProps & { tone?: "green" | "gold" }) {
  const id = useId();
  const t =
    tone === "green"
      ? { side: "#063A25", a: "#2E9A69", b: "#0E5B3C", inner: "#127048", mark: "#F4B728" }
      : { side: "#8A5C00", a: "#FFE08A", b: "#E0A010", inner: "#F4B728", mark: "#17150F" };
  return (
    <Svg viewBox="0 0 124 132" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.a} />
          <stop offset="1" stopColor={t.b} />
        </linearGradient>
      </defs>
      <path d={SHIELD} transform="translate(5 9)" fill={t.side} />
      <path d={SHIELD} transform="translate(2.5 4.5)" fill={t.side} />
      <path d={SHIELD} fill={`url(#${id}s)`} />
      <path d="M60 18l35 12v26c0 23-14 40-35 48z" fill={t.inner} opacity="0.55" />
      <path d="M41 60l14 14 25-28" fill="none" stroke={t.mark} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 30l30-10.500" fill="none" stroke="#FFFFFF" strokeWidth="3.500" strokeLinecap="round" opacity="0.4" />
    </Svg>
  );
}

/** An open padlock: access that a pass unlocks. */
export function Padlock({ className, label }: ArtProps) {
  const id = useId();
  return (
    <Svg viewBox="0 0 150 170" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="0.55" stopColor="#F4B728" />
          <stop offset="1" stopColor="#D99A0B" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F8F5EC" />
          <stop offset="1" stopColor="#A9A393" />
        </linearGradient>
      </defs>
      <g transform="rotate(-8 75 85)">
        <path d="M52 76V44a26 26 0 0152 0v6" fill="none" stroke={`url(#${id}m)`} strokeWidth="15" strokeLinecap="round" />
        <rect x="34" y="78" width="96" height="80" rx="20" fill="#8A5C00" />
        <rect x="26" y="70" width="96" height="80" rx="20" fill={`url(#${id}b)`} />
        <circle cx="74" cy="103" r="10" fill="#17150F" />
        <path d="M70 108h8l3 20H67z" fill="#17150F" />
        <path d="M40 86c4-5 9-7 16-7" fill="none" stroke="#FFF3C4" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
      </g>
    </Svg>
  );
}

/** Two stacked tickets with a notch and a stub. */
export function TicketStack({ className, label }: ArtProps) {
  const id = useId();
  const shape = "M18 0h164a18 18 0 0118 18v26a12 12 0 000 24v26a18 18 0 01-18 18H18A18 18 0 010 94V68a12 12 0 000-24V18A18 18 0 0118 0z";
  return (
    <Svg viewBox="0 0 250 200" className={className} label={label}>
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3A362E" />
          <stop offset="0.6" stopColor="#17150F" />
        </linearGradient>
      </defs>
      <g transform="translate(38 70) rotate(9 100 56)">
        <path d={shape} fill="#FAF7F0" />
        <path d="M140 8v96" stroke="#857F6E" strokeWidth="2" strokeDasharray="5 6" />
      </g>
      <g transform="translate(14 34) rotate(-10 100 56)">
        <path d={shape} transform="translate(4 6)" fill="#000" opacity="0.35" />
        <path d={shape} fill={`url(#${id}t)`} />
        <path d="M140 8v96" stroke="#F8F5EC" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="5 6" />
        <rect x="22" y="24" width="74" height="10" rx="5" fill="#F8F5EC" />
        <rect x="22" y="44" width="96" height="7" rx="3.500" fill="#F8F5EC" opacity="0.4" />
        <rect x="22" y="76" width="50" height="12" rx="6" fill="#F4B728" />
        <path d="M156 44h28v28h-28z" fill="none" stroke="#F4B728" strokeWidth="4" strokeLinejoin="round" />
        <rect x="165" y="53" width="10" height="10" rx="2" fill="#F4B728" />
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
      <Coin className="!absolute bottom-[19%] left-[9%] !w-[46%]" />
      <Coin className="!absolute bottom-[2%] left-[50%] !w-[42%]" />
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
  const n = 21;
  const cells: string[] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  let seed = 0x2f6e2b1;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if (finder(x, y)) continue;
      if ((seed >> 16) % 5 < 2) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  const eye = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return (
    <svg viewBox="0 0 21 21" className={className} aria-hidden focusable="false" shapeRendering="crispEdges">
      <path d={`${eye(0, 0)}${eye(14, 0)}${eye(0, 14)}${cells.join("")}`} fill="currentColor" fillRule="evenodd" />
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
