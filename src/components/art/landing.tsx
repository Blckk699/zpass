// Art v2, landing scenes: the three bento illustrations, four small card illustrations and the who-sees-what
// icons. Everything is inline SVG composed with a little CSS (.zp-scene* in globals.css §8), decorative and
// aria-hidden. Numbers and "ZEC" are the only glyphs drawn here; all real copy stays in the page.
import { useId, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { Coin, CoinStack, Padlock, Shield, TicketStack } from "./index";

type P = { className?: string };

function Scene({ name, className, children }: P & { name: string; children: ReactNode }) {
  return (
    <span className={cx("zp-scene", `zp-scene--${name}`, className)} aria-hidden>
      {children}
    </span>
  );
}

function CheckBadge({ className }: P) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} focusable="false">
      <defs>
        <linearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#5FD39A" />
          <stop offset="1" stopColor="#12693C" />
        </linearGradient>
        <radialGradient id={`${id}o`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </radialGradient>
      </defs>
      <circle className="zp-badge__ring" cx="32" cy="32" r="26" fill="none" stroke="#62CC97" strokeWidth="3" />
      {[3, 2.4, 1.8, 1.2, 0.6].map((k) => <circle key={k} cx={32 + k / 2} cy={32 + k} r="26" fill="#052E1E" />)}
      <circle cx="35" cy="35" r="26" fill="none" stroke="#2E9A69" strokeWidth="1.2" opacity="0.5" />
      <circle cx="32" cy="32" r="26" fill={`url(#${id})`} />
      <circle cx="32" cy="32" r="26" fill={`url(#${id}o)`} />
      <circle cx="32" cy="32" r="25" fill="none" stroke="#B9F3D3" strokeWidth="1.5" opacity="0.6" />
      <path d="M20.5 33l8 8 15-17" transform="translate(0.8 1.6)" fill="none" stroke="#063A25" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" />
      <path className="zp-badge__tick" d="M20.5 33l8 8 15-17" pathLength="1" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 22c3-6 8-10 15-11.5" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

/** Билеты: three layered tickets, a scanner frame over the QR and a check-in badge. */
export function TicketsArt({ className }: P) {
  return (
    <Scene name="tickets" className={className}>
      <i className="zp-scene__glow" />
      <i className="zp-scene__floor" />
      <TicketStack className="zp-scene__main" />
      <CheckBadge className="zp-scene__badge" />
      <svg viewBox="0 0 40 40" className="zp-scene__spark" focusable="false">
        <path d="M20 2c1.5 10 6 16 18 18-12 2-16.5 8-18 18-1.5-10-6-16-18-18 12-2 16.5-8 18-18z" fill="#F4B728" />
      </svg>
    </Scene>
  );
}

function LessonPage({ className }: P) {
  const id = useId();
  return (
    <svg viewBox="0 0 220 190" className={className} focusable="false">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EFE9DA" />
        </linearGradient>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3D392F" />
          <stop offset="1" stopColor="#12110D" />
        </linearGradient>
        <radialGradient id={`${id}g`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#F4B728" stopOpacity="0.55" />
          <stop offset="1" stopColor="#F4B728" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>
      <rect x="14" y="22" width="196" height="160" rx="20" fill="#4A3500" opacity="0.45" filter={`url(#${id}b)`} />
      {[4, 3, 2, 1].map((k) => <rect key={k} x={8 + k / 2} y={8 + k} width="196" height="160" rx="20" fill={k === 4 ? "#A9A18B" : "#C9C2AE"} />)}
      <rect x="8" y="8" width="196" height="160" rx="20" fill={`url(#${id}p)`} />
      {/* window chrome */}
      <circle cx="26" cy="25" r="3.5" fill="#E5484D" />
      <circle cx="38" cy="25" r="3.5" fill="#F4B728" />
      <circle cx="50" cy="25" r="3.5" fill="#62CC97" />
      <rect x="66" y="19" width="92" height="12" rx="6" fill="#17150F" opacity="0.08" />
      <path d="M73.5 26.5v-3a2.5 2.5 0 015 0v3" fill="none" stroke="#17150F" strokeWidth="1.4" opacity="0.5" />
      <rect x="72" y="25.5" width="8" height="5" rx="1.5" fill="#17150F" opacity="0.5" />
      {/* video */}
      <rect x="20" y="42" width="116" height="72" rx="12" fill={`url(#${id}v)`} />
      <circle className="zp-lp__halo" cx="78" cy="78" r="34" fill={`url(#${id}g)`} />
      <circle cx="78.6" cy="79.4" r="17" fill="#9C6A00" />
      <circle cx="78" cy="78" r="17" fill="#F4B728" />
      <circle cx="78" cy="78" r="16" fill="none" stroke="#FFF3C4" strokeWidth="1.5" opacity="0.8" />
      <path d="M73 69.5v17l14-8.5z" fill="#17150F" stroke="#17150F" strokeWidth="2" strokeLinejoin="round" />
      <rect x="28" y="103" width="100" height="4" rx="2" fill="#F8F5EC" opacity="0.25" />
      <g className="zp-lp__prog">
        <rect x="28" y="103" width="42" height="4" rx="2" fill="#F4B728" />
        <circle cx="70" cy="105" r="4" fill="#FFE08A" />
      </g>
      {/* lesson list */}
      <g>
        <rect x="146" y="42" width="46" height="20" rx="7" fill="#17150F" />
        <path d="M153 52l3 3 5-6" fill="none" stroke="#62CC97" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="165" y="49.5" width="20" height="5" rx="2.5" fill="#F8F5EC" opacity="0.7" />
        <rect x="146" y="68" width="46" height="20" rx="7" fill="#F4B728" />
        <path d="M153.5 73.5v9l7-4.5z" fill="#17150F" />
        <rect x="165" y="75.5" width="20" height="5" rx="2.5" fill="#17150F" opacity="0.75" />
        <rect x="146" y="94" width="46" height="20" rx="7" fill="#17150F" opacity="0.08" />
        <rect x="165" y="101.5" width="16" height="5" rx="2.5" fill="#17150F" opacity="0.3" />
        <circle cx="156" cy="104" r="3" fill="none" stroke="#17150F" strokeWidth="1.6" opacity="0.4" />
      </g>
      <rect x="20" y="126" width="98" height="9" rx="4.5" fill="#17150F" />
      <rect x="20" y="142" width="150" height="6" rx="3" fill="#17150F" opacity="0.22" />
      <rect x="20" y="153" width="112" height="6" rx="3" fill="#17150F" opacity="0.22" />
    </svg>
  );
}

/** Курсы: a lesson page with a glowing video, opened by an ink padlock in front. */
export function CourseArt({ className }: P) {
  return (
    <Scene name="course" className={className}>
      <i className="zp-scene__glow" />
      <i className="zp-scene__floor" />
      <LessonPage className="zp-scene__main" />
      <Padlock tone="ink" className="zp-scene__lock" />
      <svg viewBox="0 0 40 40" className="zp-scene__spark" focusable="false">
        <path d="M20 2c1.5 10 6 16 18 18-12 2-16.5 8-18 18-1.5-10-6-16-18-18 12-2 16.5-8 18-18z" fill="#FFF6D2" />
      </svg>
    </Scene>
  );
}

const FEED = [
  { no: "cd8c", amt: "0.05", tone: "gold", ago: 0 },
  { no: "71f0", amt: "0.20", tone: "paper", ago: 1 },
  { no: "9a3e", amt: "0.01", tone: "gold", ago: 2 },
] as const;

function FundPanel({ className }: P) {
  const id = useId();
  return (
    <svg viewBox="0 0 300 214" className={className} focusable="false">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1C7A53" />
          <stop offset="1" stopColor="#0A4A31" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="1" stopColor="#F4B728" />
        </linearGradient>
        <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="9" /></filter>
        <clipPath id={`${id}c`}><rect x="26" y="56" width="169" height="12" rx="6" /></clipPath>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="12" y="20" width="280" height="186" rx="24" fill="#021A10" opacity="0.6" filter={`url(#${id}b)`} />
      <rect x="6" y="6" width="288" height="196" rx="24" fill={`url(#${id}p)`} />
      <rect x="6.75" y="6.75" width="286.5" height="194.5" rx="23.25" fill="none" stroke="#C2DECE" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* goal */}
      <text x="26" y="44" fill="#F3F8EF" style={{ font: "800 26px/1 var(--zp-display)", letterSpacing: "-0.03em" }}>3.42</text>
      <text x="88" y="44" fill="#F4B728" style={{ font: "600 13px/1 var(--zp-mono)" }}>ZEC</text>
      <text x="274" y="44" textAnchor="end" fill="#C2DECE" style={{ font: "500 13px/1 var(--zp-mono)" }}>68%</text>
      <rect x="26" y="56" width="248" height="12" rx="6" fill="#021A10" opacity="0.45" />
      <rect x="26" y="56" width="169" height="12" rx="6" fill={`url(#${id}g)`} className="zp-scene__bar" />
      <rect x="30" y="58.5" width="150" height="3" rx="1.5" fill="#fff" opacity="0.45" />
      <g clipPath={`url(#${id}c)`}>
        <rect className="zp-fp__shine" x="-30" y="56" width="30" height="12" fill={`url(#${id}s)`} />
      </g>
      <path d="M218 53v18" stroke="#F3F8EF" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="2 3" />
      {/* feed */}
      {FEED.map((r, i) => {
        const y = 84 + i * 38;
        return (
          <g key={r.no} opacity={1 - i * 0.14} className={i === 0 ? "zp-fp__new" : undefined}>
            <rect x="18" y={y} width="264" height="32" rx="12" fill="#F3F8EF" opacity={i === 0 ? 0.14 : 0.07} />
            <circle cx="38" cy={y + 16} r="10" fill={r.tone === "gold" ? "#F4B728" : "#F8F5EC"} />
            <circle cx="38" cy={y + 16} r="9" fill="none" stroke={r.tone === "gold" ? "#FFE9A6" : "#fff"} strokeWidth="1.2" />
            <path d={`M34 ${y + 12}h8l-8 8h8`} fill="none" stroke="#17150F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <text x="58" y={y + 21} fill="#C2DECE" style={{ font: "500 13px/1 var(--zp-mono)" }}>
              ···· <tspan fill="#F3F8EF">{r.no}</tspan>
            </text>
            <text x="270" y={y + 21} textAnchor="end" fill={i === 0 ? "#FFE08A" : "#F3F8EF"} style={{ font: "600 13px/1 var(--zp-mono)" }}>
              +{r.amt}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Сборы: a live fundraiser panel (goal bar and feed) next to a growing coin stack, with a coin dropping in. */
export function FundArt({ className }: P) {
  return (
    <Scene name="fund" className={className}>
      <i className="zp-scene__glow" />
      <FundPanel className="zp-scene__panel" />
      <CoinStack className="zp-scene__coins" />
      <Coin className="zp-scene__drop" />
    </Scene>
  );
}

export type MoreKind = "stream" | "membership" | "gift" | "telegram";

/** Small illustrations for the "more uses" cards: OBS alert, 30-day calendar, gift box, paper plane. */
export function MoreArt({ kind, className }: P & { kind: MoreKind }) {
  const id = useId();
  const blur = (
    <filter id={`${id}b`} x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="3.5" /></filter>
  );
  const cls = cx("zp-moreart", className);
  if (kind === "stream")
    return (
      <svg viewBox="0 0 132 96" className={cls} aria-hidden focusable="false">
        <defs>
          {blur}
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3D392F" />
            <stop offset="1" stopColor="#12110D" />
          </linearGradient>
        </defs>
        <rect x="8" y="16" width="92" height="64" rx="12" fill="#000" opacity="0.3" filter={`url(#${id}b)`} />
        <rect x="6" y="9" width="92" height="64" rx="12" fill="#000" />
        <rect x="4" y="6" width="92" height="64" rx="12" fill={`url(#${id}s)`} />
        <rect x="4.6" y="6.6" width="90.8" height="62.8" rx="11.4" fill="none" stroke="#F8F5EC" strokeOpacity="0.2" strokeWidth="1.2" />
        <rect x="12" y="14" width="34" height="13" rx="6.5" fill="#E5484D" />
        <circle cx="19.5" cy="20.5" r="2.6" fill="#fff" className="zp-moreart__blink" />
        <rect x="25" y="18.5" width="15" height="4" rx="2" fill="#fff" />
        <rect x="12" y="36" width="30" height="4" rx="2" fill="#F4B728" opacity="0.55" />
        <rect x="12" y="45" width="42" height="4" rx="2" fill="#F8F5EC" opacity="0.18" />
        <rect x="12" y="54" width="24" height="4" rx="2" fill="#F8F5EC" opacity="0.18" />
        <rect x="66" y="42" width="22" height="20" rx="6" fill="#F8F5EC" opacity="0.14" />
        <circle cx="77" cy="49.5" r="3.6" fill="#F8F5EC" opacity="0.4" />
        <path d="M70 62a7 7 0 0114 0z" fill="#F8F5EC" opacity="0.4" />
        <g className="zp-moreart__pop">
          <rect x="50" y="56" width="78" height="34" rx="12" fill="#4A3500" opacity="0.45" filter={`url(#${id}b)`} />
          <rect x="48" y="50" width="78" height="34" rx="12" fill="#FFFDF7" />
          <rect x="48.75" y="50.75" width="76.5" height="32.5" rx="11.25" fill="none" stroke="#F4B728" strokeWidth="1.5" />
          <circle cx="66" cy="67" r="10" fill="#F4B728" />
          <circle cx="66" cy="67" r="9" fill="none" stroke="#FFE9A6" strokeWidth="1.2" />
          <path d="M62 63h8l-8 8h8" fill="none" stroke="#17150F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="82" y="60" width="34" height="6" rx="3" fill="#17150F" />
          <rect x="82" y="71" width="24" height="5" rx="2.5" fill="#17150F" opacity="0.3" />
        </g>
        <path className="zp-moreart__burst" d="M112 30l5-9M121 37l9-4M104 27l-1-9" stroke="#F4B728" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  if (kind === "membership")
    return (
      <svg viewBox="0 0 132 96" className={cls} aria-hidden focusable="false">
        <defs>
          {blur}
          <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#EFE9DA" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFE08A" />
            <stop offset="1" stopColor="#E0A010" />
          </linearGradient>
        </defs>
        <g transform="rotate(-5 50 50)">
          <rect x="10" y="20" width="84" height="70" rx="14" fill="#4A3500" opacity="0.4" filter={`url(#${id}b)`} />
          <rect x="9" y="13" width="84" height="70" rx="14" fill="#B9B19B" />
          <rect x="6" y="10" width="84" height="70" rx="14" fill={`url(#${id}p)`} />
          <path d="M6 24a14 14 0 0114-14h56a14 14 0 0114 14v6H6z" fill={`url(#${id}g)`} />
          <rect x="16" y="17" width="30" height="6" rx="3" fill="#17150F" opacity="0.7" />
          <path d="M26 4v11M70 4v11" stroke="#17150F" strokeWidth="5" strokeLinecap="round" />
          <path d="M26 4v5M70 4v5" stroke="#8E8877" strokeWidth="2" strokeLinecap="round" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => {
              const on = r * 6 + c < 13;
              return <rect key={`${r}${c}`} x={14 + c * 12} y={37 + r * 13} width="8.5" height="8.5" rx="3" fill={on ? "#17150F" : "#17150F"} opacity={on ? 0.85 : 0.13} />;
            }),
          )}
          <rect x="24.5" y="62" width="11.5" height="10.5" rx="3.5" fill="none" stroke="#F4B728" strokeWidth="2.5" />
        </g>
        <g className="zp-moreart__pop">
          <circle cx="100" cy="64" r="25" fill="#000" opacity="0.3" filter={`url(#${id}b)`} />
          <circle cx="98.5" cy="59.5" r="25" fill="#000" />
          <circle cx="97" cy="57" r="25" fill="#211E18" />
          <circle cx="97" cy="57" r="18" fill="none" stroke="#F8F5EC" strokeOpacity="0.16" strokeWidth="5" />
          <path className="zp-moreart__arc" d="M97 39a18 18 0 11-17.4 13.4" pathLength="1" fill="none" stroke="#F4B728" strokeWidth="5" strokeLinecap="round" />
          <path d="M74.5 47.5l5 5.5 5.5-5" fill="none" stroke="#F4B728" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="97" y="63" textAnchor="middle" fill="#F8F5EC" style={{ font: "800 16px/1 var(--zp-display)", letterSpacing: "-0.04em" }}>30</text>
        </g>
      </svg>
    );
  if (kind === "gift")
    return (
      <svg viewBox="0 0 132 96" className={cls} aria-hidden focusable="false">
        <defs>
          {blur}
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2E9A69" />
            <stop offset="1" stopColor="#0B5236" />
          </linearGradient>
          <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5FD39A" />
            <stop offset="1" stopColor="#1A8257" />
          </linearGradient>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFE89A" />
            <stop offset="1" stopColor="#E0A010" />
          </linearGradient>
        </defs>
        <ellipse cx="62" cy="90" rx="46" ry="5" fill="#052E1E" opacity="0.28" filter={`url(#${id}b)`} />
        {/* a pass peeking out */}
        <g className="zp-moreart__pop"><g transform="rotate(16 86 30)">
          <path d="M66 12h40a6 6 0 016 6v8a4 4 0 000 8v14H60V34a4 4 0 000-8v-8a6 6 0 016-6z" fill="#17150F" />
          <rect x="68" y="20" width="24" height="5" rx="2.5" fill="#F8F5EC" />
          <rect x="68" y="30" width="16" height="4" rx="2" fill="#F4B728" />
          <path d="M98 14v30" stroke="#F8F5EC" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="2.5 3" />
        </g></g>
        {/* box */}
        <path d="M24 50h76v32a8 8 0 01-8 8H32a8 8 0 01-8-8z" fill={`url(#${id}a)`} />
        <path d="M24 50h76v9H24z" fill="#052E1E" opacity="0.35" />
        <rect x="55" y="50" width="14" height="40" fill={`url(#${id}g)`} />
        <path d="M55 50h14v9H55z" fill="#7A5000" opacity="0.35" />
        {/* lid, lifted */}
        <g className="zp-moreart__lid"><g transform="rotate(-7 60 42)">
          <rect x="17" y="35" width="90" height="18" rx="7" fill="#052E1E" />
          <rect x="16" y="32" width="90" height="18" rx="7" fill={`url(#${id}l)`} />
          <rect x="16.75" y="32.75" width="88.5" height="16.5" rx="6.25" fill="none" stroke="#B9F3D3" strokeOpacity="0.6" strokeWidth="1.2" />
          <rect x="54" y="32" width="14" height="18" fill={`url(#${id}g)`} />
          {/* bow */}
          <path d="M61 32C52 14 34 12 34 22s14 12 27 10z" fill={`url(#${id}g)`} stroke="#B87C00" strokeWidth="1.2" />
          <path d="M61 32c9-18 27-20 27-10S74 34 61 32z" fill={`url(#${id}g)`} stroke="#B87C00" strokeWidth="1.2" />
          <path d="M44 22c4 4 10 7 15 8M78 22c-4 4-10 7-15 8" fill="none" stroke="#B87C00" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          <rect x="55.5" y="26" width="11" height="10" rx="4" fill="#FFE89A" stroke="#B87C00" strokeWidth="1.2" />
        </g></g>
        <path className="zp-moreart__twinkle" d="M112 62c.8 5 3 8 9 9-6 1-8.2 4-9 9-.8-5-3-8-9-9 6-1 8.2-4 9-9z" fill="#F4B728" />
        <circle cx="14" cy="60" r="3" fill="#F4B728" />
      </svg>
    );
  return (
    <svg viewBox="0 0 132 96" className={cls} aria-hidden focusable="false">
      <defs>
        {blur}
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9BDCFF" />
          <stop offset="1" stopColor="#3BA4E8" />
        </linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2F93D9" />
          <stop offset="1" stopColor="#12609B" />
        </linearGradient>
      </defs>
      <path className="zp-moreart__trail" d="M6 86c14 2 26-2 34-12" fill="none" stroke="#2F93D9" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" />
      <ellipse cx="78" cy="88" rx="34" ry="4" fill="#0B3A5E" opacity="0.25" filter={`url(#${id}b)`} />
      <g className="zp-moreart__pop">
        <path d="M124 8L22 44l32 13z" fill={`url(#${id}a)`} />
        <path d="M124 8L54 57l10 31z" fill={`url(#${id}d)`} />
        <path d="M124 8L64 88l14-23z" fill="#0E4F80" />
        <path d="M124 8L78 65l26 12z" fill={`url(#${id}a)`} />
        <path d="M124 8L22 44" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      </g>
      <g transform="rotate(-10 26 72)">
        <circle cx="27.5" cy="74" r="13" fill="#7A5000" />
        <circle cx="26" cy="71.5" r="13" fill="#F4B728" />
        <circle cx="26" cy="71.5" r="12" fill="none" stroke="#FFE9A6" strokeWidth="1.2" />
        <path d="M21 66.5h10l-10 10h10" fill="none" stroke="#6B4700" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export type WhoKind = "buyer" | "organizer" | "service" | "checker" | "public" | "chain";

const WHO_PATHS: Record<WhoKind, ReactNode> = {
  buyer: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c.6-4.2 3.6-6.5 7.5-6.5s6.9 2.3 7.5 6.5" />
    </>
  ),
  organizer: (
    <>
      <path d="M4 10.5v3a1 1 0 001 1h2.5l7.5 4v-13l-7.5 4H5a1 1 0 00-1 1z" />
      <path d="M18 9.5a3.5 3.5 0 010 5M8 14.5l1 5" />
    </>
  ),
  service: <path d="M7 6.5h10L7 17.5h10M12 3.5v3M12 17.5v3" />,
  checker: (
    <>
      <path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2" />
      <path d="M8.5 12.5l2.5 2.5 4.5-5.5" />
    </>
  ),
  public: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.6 2.6 3.8 5.4 3.8 8.5s-1.2 5.9-3.8 8.5c-2.6-2.6-3.8-5.4-3.8-8.5s1.2-5.9 3.8-8.5z" />
    </>
  ),
  chain: (
    <>
      <path d="M12 3.5l7 3.8v8.4l-7 3.8-7-3.8V7.3z" />
      <path d="M5 7.3l7 3.9 7-3.9M12 11.2v8.3" />
    </>
  ),
};

/** Role avatar for a who-sees-what row: a stroke icon on a tinted tile (tint comes from CSS per data-w). */
export function WhoIcon({ kind }: { kind: WhoKind }) {
  return (
    <span className="zp-who__ava" data-w={kind} aria-hidden>
      <svg viewBox="0 0 24 24" focusable="false">{WHO_PATHS[kind]}</svg>
    </span>
  );
}

/** Eye / crossed-out eye chip that leads a "sees" / "doesn't see" cell. */
export function EyeChip({ off }: { off?: boolean }) {
  return (
    <span className={cx("zp-eye", off && "zp-eye--off")} aria-hidden>
      <svg viewBox="0 0 24 24" focusable="false">
        {off ? (
          <>
            <path d="M9.8 5.8A9.6 9.6 0 0112 5.5c5.2 0 8.4 4.3 9.5 6.5a12.5 12.5 0 01-2.7 3.5M6.3 7.7A12.8 12.8 0 002.5 12c1.1 2.2 4.3 6.5 9.5 6.5a9.4 9.4 0 004.3-1" />
            <path d="M9.9 10a3 3 0 004.2 4.2M4 4l16 16" />
          </>
        ) : (
          <>
            <path d="M2.5 12C3.6 9.8 6.8 5.5 12 5.5s8.4 4.3 9.5 6.5c-1.1 2.2-4.3 6.5-9.5 6.5S3.6 14.2 2.5 12z" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
      </svg>
    </span>
  );
}

/** The who-sees-what emblem: the shield on a dashed orbit with three chips (hidden, key, locked). */
export function WhoShield({ className }: P) {
  return (
    <span className={cx("zp-whoart", className)} aria-hidden>
      <svg viewBox="0 0 240 190" className="zp-whoart__orbit" focusable="false">
        <ellipse cx="120" cy="98" rx="108" ry="74" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" opacity="0.4" />
        <ellipse cx="120" cy="98" rx="74" ry="50" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" opacity="0.22" />
      </svg>
      <Shield className="zp-whoart__shield" />
      <span className="zp-whoart__chip zp-whoart__chip--a"><EyeChip off /></span>
      <span className="zp-whoart__chip zp-whoart__chip--b">
        <svg viewBox="0 0 24 24" focusable="false"><circle cx="8" cy="12" r="4" /><path d="M12 12h9M18 12v3M21 12v2" /></svg>
      </span>
      <span className="zp-whoart__chip zp-whoart__chip--c">
        <svg viewBox="0 0 24 24" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8 10.5V8a4 4 0 018 0v2.5" /></svg>
      </span>
    </span>
  );
}
