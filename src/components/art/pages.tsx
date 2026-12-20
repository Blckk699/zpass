// Art v3, app pages: product UI vignettes. Crisp fragments of ZPass's own interface (a pass card, a payment
// request, a toast, a feature chip, a skeleton list) floating over faint concentric rings with soft shadows, each
// with one small moment (a toast slides in, a tick draws, a bar fills). Real DOM, so text stays sharp at any size.
// Every visible word comes from the caller (existing i18n strings or data such as a pass number), never new copy.
// Decorative: aria-hidden. Motion is in ./pages.css, transform/opacity only, and rests in its final pose under
// prefers-reduced-motion.
import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { LogoMark, qrPath } from "./index";
import "./pages.css";

type P = { className?: string };

function Stage({ name, className, children }: P & { name: string; children: ReactNode }) {
  return (
    <div className={cx("zp-vg", name, className)} aria-hidden>
      <i className="zp-vg__rings" />
      {children}
    </div>
  );
}

type IconName = "ticket" | "clock" | "eye" | "check" | "x" | "bang" | "gift" | "link" | "shield" | "hourglass" | "doc";
const ICON: Record<IconName, ReactNode> = {
  ticket: <path d="M4 7a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2a2 2 0 000-4z M14 5v12" />,
  clock: <path d="M12 7v5l3 2 M12 3a9 9 0 100 18 9 9 0 000-18z" />,
  eye: <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z M12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z" />,
  check: <path className="zp-vg__tick" pathLength={1} d="M5.5 12.5l4.2 4.2L18.5 7.8" />,
  x: <path className="zp-vg__tick" pathLength={1} d="M7 7l10 10M17 7L7 17" />,
  bang: <path d="M12 6.5v7 M12 17.2v.3" />,
  gift: <path d="M4 10h16v10H4z M3 7h18v3H3z M12 7v13 M12 7c-1.5-3-5.5-3.5-5.5-1S10 7 12 7zm0 0c1.5-3 5.5-3.5 5.5-1S14 7 12 7z" />,
  link: <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1 M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />,
  shield: <path d="M12 3l7.5 3v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.5V6z M8.8 12l2.3 2.3 4.2-4.6" />,
  hourglass: <path d="M7 3h10 M7 21h10 M8 3c0 5 8 5 8 9s-8 4-8 9 M16 3c0 5-8 5-8 9s8 4 8 9" />,
  doc: <path d="M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5" />,
};

function Ico({ name, className }: P & { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("zp-vg__ico", className)} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {ICON[name]}
    </svg>
  );
}

type Tone = "gold" | "green" | "amber" | "red" | "ink" | "muted";

/** Feature-label chip: a tinted icon tile and a short label. */
function Chip({ icon, tone = "gold", children, className }: P & { icon: IconName; tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx("zp-vg__chip", className)}>
      <span className={cx("zp-vg__tile", `is-${tone}`)}><Ico name={icon} /></span>
      <span className="zp-vg__chiptext">{children}</span>
    </span>
  );
}

/** Notification card: round icon, a bold title and an optional mono line. */
function Toast({ icon, tone, title, sub, className, big }: P & { icon: IconName; tone: Tone; title: ReactNode; sub?: ReactNode; big?: boolean }) {
  return (
    <span className={cx("zp-vg__toast", big && "is-big", className)}>
      <span className={cx("zp-vg__badge", `is-${tone}`)}><Ico name={icon} /></span>
      <span className="zp-vg__toasttext">
        <b>{title}</b>
        {sub && <span>{sub}</span>}
      </span>
    </span>
  );
}

function MiniQr({ className }: P) {
  return (
    <svg viewBox="-1.5 -1.5 24 24" className={cx("zp-vg__qr", className)} focusable="false" shapeRendering="crispEdges">
      <rect x="-1.5" y="-1.5" width="24" height="24" rx="3" fill="#fff" />
      <path d={qrPath()} fill="#17150F" fillRule="evenodd" />
    </svg>
  );
}

/** "a1b2c3d4e5f6a7b8" → "a1b2 c3d4 e5f6 a7b8", the last group lit. */
function Fp({ value }: { value: string }) {
  const g = (value.replace(/\s+/g, "").match(/.{1,4}/g) ?? []).slice(0, 4);
  return (
    <span className="zp-vg__fp">
      {g.slice(0, -1).join(" ")} <b>{g[g.length - 1]}</b>
    </span>
  );
}

/** The pass as a small ink card with a perforation, a stub QR and the number. */
function MiniPass({ title, fp, className, light }: P & { title?: string; fp?: string; light?: boolean }) {
  return (
    <span className={cx("zp-vg__pass", light && "is-light", className)}>
      <span className="zp-vg__passbody">
        <LogoMark className="zp-vg__mark" />
        {title ? <span className="zp-vg__passtitle">{title}</span> : <i className="zp-vg__line" style={{ width: "70%" }} />}
        <i className="zp-vg__line" style={{ width: "44%" }} />
      </span>
      <span className="zp-vg__passstub">
        {fp ? <Fp value={fp} /> : <span className="zp-vg__fp">···· ···· ···· <b>····</b></span>}
        <MiniQr />
      </span>
    </span>
  );
}

export type PayPhase = "awaiting" | "seen" | "paid" | "underpaid" | "expired";

/** /pay: the request (or, once paid, the pass) with a status toast. Labels come from the pay namespace. */
export function PayVignette({
  phase,
  title,
  amount,
  status,
  sub,
  fp,
  progress,
  className,
}: P & {
  phase: PayPhase;
  /** Offer title, for the chip and the pass. */
  title: string;
  /** "0.01603000 ZEC" */
  amount: string;
  /** Toast title: the step word for this phase. */
  status: string;
  /** Toast second line (block height, amount missing). */
  sub?: string;
  fp?: string;
  /** Underpaid: share received, 0..1. */
  progress?: number;
}) {
  const tone: Tone = phase === "paid" || phase === "seen" ? "green" : phase === "underpaid" ? "amber" : phase === "expired" ? "muted" : "gold";
  const icon: IconName = phase === "paid" ? "check" : phase === "seen" ? "eye" : phase === "underpaid" ? "bang" : phase === "expired" ? "hourglass" : "clock";
  return (
    <Stage name={`zp-vg--pay is-${phase}`} className={className}>
      <Chip icon="ticket" className="zp-vg__at-chip">{title}</Chip>
      {phase === "paid" ? (
        <MiniPass title={title} fp={fp} className="zp-vg__at-card" />
      ) : (
        <span className="zp-vg__card zp-vg__at-card">
          <span className="zp-vg__row">
            <span className="zp-vg__coin">Z</span>
            <span className="zp-vg__amount">{amount}</span>
            <MiniQr className="zp-vg__push" />
          </span>
          <i className="zp-vg__line" style={{ width: "78%" }} />
          <i className="zp-vg__line" style={{ width: "52%" }} />
          <span className={cx("zp-vg__bar", `is-${tone}`)}>
            <i style={phase === "underpaid" && progress != null ? { transform: `scaleX(${Math.max(0.08, Math.min(1, progress))})` } : undefined} />
          </span>
        </span>
      )}
      <Toast icon={icon} tone={tone} title={status} sub={sub} className="zp-vg__at-toast" />
    </Stage>
  );
}

/** Door checker and /c, on the green or red field: the pass card and a big verdict toast. */
export function SignalVignette({ kind, fp, label, sub, className }: P & { kind: "admit" | "deny"; fp?: string; label: string; sub?: string }) {
  const admit = kind === "admit";
  return (
    <Stage name={admit ? "zp-vg--admit" : "zp-vg--deny"} className={className}>
      <MiniPass fp={fp} light className="zp-vg__at-card" />
      <Toast big icon={admit ? "check" : "x"} tone={admit ? "green" : "red"} title={label} sub={sub} className="zp-vg__at-toast" />
    </Stage>
  );
}

/** Empty states and 404s: a faint skeleton list and one chip that says what is (not) here. */
export function EmptyVignette({ label, count, icon = "ticket", className }: P & { label: string; count?: string; icon?: IconName }) {
  return (
    <Stage name="zp-vg--empty" className={className}>
      <span className="zp-vg__card zp-vg__skel zp-vg__at-card">
        {[62, 48, 56].map((w) => (
          <span key={w} className="zp-vg__row">
            <i className="zp-vg__dot" />
            <i className="zp-vg__line" style={{ width: `${w}%` }} />
          </span>
        ))}
      </span>
      <Chip icon={icon} tone="muted" className="zp-vg__at-chip">
        {label}
        {count && <em>{count}</em>}
      </Chip>
    </Stage>
  );
}

/** /gift: the gift card with its ribbon and a claim-link chip. */
export function GiftVignette({ title, label, className }: P & { title: string; label: string }) {
  return (
    <Stage name="zp-vg--gift" className={className}>
      <span className="zp-vg__giftcard zp-vg__at-card">
        <i className="zp-vg__ribbon" />
        <span className="zp-vg__tile is-ink"><Ico name="gift" /></span>
        <span className="zp-vg__passtitle">{title}</span>
        <i className="zp-vg__line" style={{ width: "48%" }} />
      </span>
      <Chip icon="link" tone="green" className="zp-vg__at-toast">{label}</Chip>
    </Stage>
  );
}

/** /privacy and /terms: a document with a shield chip. */
export function LegalVignette({ label, className }: P & { label: string }) {
  return (
    <Stage name="zp-vg--legal" className={className}>
      <span className="zp-vg__card zp-vg__at-card">
        <span className="zp-vg__row"><span className="zp-vg__tile is-gold"><Ico name="doc" /></span><i className="zp-vg__line" style={{ width: "55%" }} /></span>
        <i className="zp-vg__line" style={{ width: "90%" }} />
        <i className="zp-vg__line" style={{ width: "80%" }} />
        <i className="zp-vg__line" style={{ width: "64%" }} />
      </span>
      <Chip icon="shield" tone="green" className="zp-vg__at-toast">{label}</Chip>
    </Stage>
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
