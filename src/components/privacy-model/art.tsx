// Decorative art for /privacy-model, in the product-UI-vignette style of src/components/art/pages.tsx: crisp
// fragments of ZPass's own interface over faint rings. Every word comes from the caller; the only fixed text is
// data (a pass number, an amount, a memo prefix). All of it is aria-hidden: the page says the same in real text.
import type { ReactNode } from "react";
import { EyeChip } from "@/components/art/landing";
import { LogoMark, qrPath } from "@/components/art";
import { cx } from "@/components/ui/cx";
import type { Party, Step } from "./model";
import "./privacy-model.css";

export const FP = "cd8c";
export const AMOUNT = "0.016 ZEC";

type IcoName = "key" | "qr" | "lock" | "eye" | "pass" | "sign" | "bang" | "doc" | "scale" | "code";
const ICO: Record<IcoName, ReactNode> = {
  key: <path d="M8 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z M11.5 12h9 M17.5 12v3 M20.5 12v2" />,
  qr: <path d="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 18h2v2h-2z M14 18h2 M18 14h2" />,
  lock: <path d="M5.5 10.5h13v10h-13z M8.5 10.5V8a3.5 3.5 0 017 0v2.5" />,
  eye: <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z M12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z" />,
  pass: <path d="M4 7a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2a2 2 0 000-4z M14 5v12" />,
  sign: <path d="M4 18c3-1 4.5-7 6.5-7s0 6 2.5 6 2.5-3 4-3 2 1.5 3 1.5 M5 21h14" />,
  bang: <path d="M12 7v6.5 M12 17v.3 M12 3l9.5 17h-19z" />,
  doc: <path d="M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5" />,
  scale: <path d="M12 4v16 M6 20h12 M4 9l3-5 3 5a3 3 0 01-6 0z M14 9l3-5 3 5a3 3 0 01-6 0z M7 4h10" />,
  code: <path d="M9 7l-5 5 5 5 M15 7l5 5-5 5" />,
};

export function Ico({ name, className }: { name: IcoName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("zp-pm-ico", className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {ICO[name]}
    </svg>
  );
}

/** Role tile like the landing's WhoIcon, plus Telegram (a paper plane), which the landing table does not list. */
const PARTY_PATHS: Record<Party, ReactNode> = {
  buyer: (<><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c.6-4.2 3.6-6.5 7.5-6.5s6.9 2.3 7.5 6.5" /></>),
  organizer: (<><path d="M4 10.5v3a1 1 0 001 1h2.5l7.5 4v-13l-7.5 4H5a1 1 0 00-1 1z" /><path d="M18 9.5a3.5 3.5 0 010 5M8 14.5l1 5" /></>),
  service: <path d="M7 6.5h10L7 17.5h10M12 3.5v3M12 17.5v3" />,
  checker: (<><path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2" /><path d="M8.5 12.5l2.5 2.5 4.5-5.5" /></>),
  public: (<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.6 3.8 5.4 3.8 8.5s-1.2 5.9-3.8 8.5c-2.6-2.6-3.8-5.4-3.8-8.5s1.2-5.9 3.8-8.5z" /></>),
  chain: (<><path d="M12 3.5l7 3.8v8.4l-7 3.8-7-3.8V7.3z" /><path d="M5 7.3l7 3.9 7-3.9M12 11.2v8.3" /></>),
  telegram: (<><path d="M20.5 4.5L3.5 11l6 2.2 2.2 6.3 3.3-4.3 4.5 3.3z" /><path d="M9.5 13.2l11-8.7" /></>),
};

export function PartyIcon({ kind }: { kind: Party }) {
  return (
    <span className="zp-who__ava zp-pm-ava" data-w={kind} aria-hidden>
      <svg viewBox="0 0 24 24" focusable="false">{PARTY_PATHS[kind]}</svg>
    </span>
  );
}

function Qr({ className }: { className?: string }) {
  return (
    <svg viewBox="-1.5 -1.5 24 24" className={cx("zp-pm-qr", className)} focusable="false" shapeRendering="crispEdges">
      <rect x="-1.5" y="-1.5" width="24" height="24" fill="#FFFFFF" />
      <path d={qrPath()} fill="#17150F" fillRule="evenodd" />
    </svg>
  );
}

function FpText({ big }: { big?: boolean }) {
  return (
    <span className={cx("zp-pm-fp", big && "is-big")}>
      ···· <b>{FP}</b>
    </span>
  );
}

/**
 * Header art: the pass with its key on the buyer's side, and the seller's view of the same order, where the pass
 * number, amount and time are visible and the name, email and sending address are blanked out.
 */
export function HeaderArt({ labels }: { labels: { sellerSees: string; pass: string; amount: string; time: string; name: string; email: string; from: string; yourKey: string } }) {
  return (
    <div className="zp-pm-art" aria-hidden>
      <i className="zp-pm-rings" />
      <div className="zp-pm-art__pass">
        <div className="zp-pm-pass">
          <div className="zp-pm-pass__body">
            <LogoMark className="zp-pm-pass__mark" />
            <span className="zp-pm-line" style={{ width: "70%" }} />
            <span className="zp-pm-line" style={{ width: "46%" }} />
          </div>
          <div className="zp-pm-pass__stub">
            <FpText />
            <Qr />
          </div>
        </div>
      </div>
      <span className="zp-pm-chip zp-pm-art__key">
        <span className="zp-pm-tile is-gold"><Ico name="key" /></span>
        <span className="zp-pm-chip__text">{labels.yourKey}</span>
      </span>
      <div className="zp-pm-card zp-pm-art__seller">
        <span className="zp-pm-card__head">
          <span className="zp-pm-tile is-ink"><Ico name="eye" /></span>
          {labels.sellerSees}
        </span>
        <span className="zp-pm-kv"><EyeChip /><span>{labels.pass}</span><FpText /></span>
        <span className="zp-pm-kv"><EyeChip /><span>{labels.amount}</span><b className="zp-pm-mono">{AMOUNT}</b></span>
        <span className="zp-pm-kv"><EyeChip /><span>{labels.time}</span><b className="zp-pm-mono">14:32</b></span>
        <span className="zp-pm-sep" />
        <span className="zp-pm-kv is-off"><EyeChip off /><span>{labels.name}</span><i className="zp-pm-redact" style={{ width: 64 }} /></span>
        <span className="zp-pm-kv is-off"><EyeChip off /><span>{labels.email}</span><i className="zp-pm-redact" style={{ width: 82 }} /></span>
        <span className="zp-pm-kv is-off"><EyeChip off /><span>{labels.from}</span><i className="zp-pm-redact" style={{ width: 54 }} /></span>
      </div>
      <span className="zp-pm-chip zp-pm-art__memo">
        <span className="zp-pm-tile is-green"><Ico name="lock" /></span>
        <span className="zp-pm-chip__text zp-pm-mono">ZPASS1:3f9a…</span>
      </span>
    </div>
  );
}

const STEP_ICON: Record<Step, IcoName> = { key: "key", request: "qr", pay: "lock", sync: "eye", pass: "pass", check: "sign" };
const STEP_TONE: Record<Step, string> = { key: "is-gold", request: "is-light", pay: "is-green", sync: "is-ink", pass: "is-gold", check: "is-green" };
const STEP_DATA: Record<Step, ReactNode> = {
  key: "ed25519 · 3f9a…",
  request: <>zcash:…?memo=</>,
  pay: AMOUNT,
  sync: "UFVK · watch-only",
  pass: "#k=… · IndexedDB",
  check: "sig ✓",
};

/** The purchase as a rail of UI chips joined by arrows. Decoration: the ordered list below carries the content. */
export function FlowRail({ chips }: { chips: Record<Step, string> }) {
  const steps = Object.keys(STEP_ICON) as Step[];
  return (
    <ol className="zp-pm-rail" aria-hidden>
      {steps.map((s, i) => (
        <li key={s} className="zp-pm-rail__item">
          <span className="zp-pm-rail__chip">
            <span className="zp-pm-rail__n">{i + 1}</span>
            <span className={cx("zp-pm-tile", STEP_TONE[s])}>{s === "request" ? <Qr className="zp-pm-qr--tile" /> : <Ico name={STEP_ICON[s]} />}</span>
            <span className="zp-pm-rail__text">
              <b>{chips[s]}</b>
              <span className="zp-pm-mono">{STEP_DATA[s]}</span>
            </span>
          </span>
          {i < steps.length - 1 && (
            <svg viewBox="0 0 24 24" className="zp-pm-rail__arrow" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="M4.5 12h15M13.5 6l6 6-6 6" />
            </svg>
          )}
        </li>
      ))}
    </ol>
  );
}
