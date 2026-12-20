// Landing art, v4: product UI vignettes. Each card shows a crisp fragment of ZPass's own UI floating on its block
// (white or ink cards, rows, chips, toasts, faint rings behind), with one small looping "moment": a toast slides in,
// a tick draws, a bar fills, a cursor clicks. Same language as the hero (src/components/hero/HeroArt.tsx).
// Everything is HTML + CSS (globals.css §8, .zp-ui*), decorative and aria-hidden. Pass numbers only, never names;
// the few words come from the art-only "landingArt" namespace. Sizes are in em of the box, whose font-size is set
// in cqw, so a vignette is the same picture at 1440 and 390. Reduced motion: every part's resting style is its
// final frame. Loops pause off-screen (UiArt).
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { LogoMark, qrPath, Shield } from "./index";
import { UiArt } from "./UiArt";

type P = { className?: string };

const LAST = "cd8c";

/** "0.05" in the page's locale ("0,05" for ru and kk). */
function useNum() {
  const comma = useLocale() !== "en";
  return (v: string) => (comma ? v.replace(".", ",") : v);
}

const ICONS = {
  check: "M6 12.5l4 4 8-9",
  unlock: "M7 11V8a5 5 0 019.6-1.9M5.5 11h13v9h-13zM12 14.5v2",
  receipt: "M6.5 3.5h11v17l-2.2-1.5-2 1.5-2.1-1.5-2.2 1.5-2.5-1.5zM9.5 8h5M9.5 11.5h5",
  globe: "M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM3.5 12h17M12 3.5c2.6 2.6 3.8 5.4 3.8 8.5s-1.2 5.9-3.8 8.5c-2.6-2.6-3.8-5.4-3.8-8.5s1.2-5.9 3.8-8.5z",
  cursor: "M5 3l13 7.5-5.6 1.4 3.3 6.3-2.4 1.2-3.3-6.3L5.5 17z",
  renew: "M19 12a7 7 0 01-12.3 4.6M5 12a7 7 0 0112.3-4.6M17.5 3.5v4h-4M6.5 20.5v-4h4",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  gift: "M4 10h16v4H4zM5.5 14h13v6.5h-13zM12 10v10.5M12 10S8.5 9.8 7.8 7.6 9.6 3.9 12 10zM12 10s3.5-.2 4.2-2.4S14.4 3.9 12 10z",
  play: "M8.5 6v12l9.5-6z",
  calendar: "M5 6.5h14v12H5zM5 10.5h14M9 4.5v4M15 4.5v4",
  lock: "M6 11h12v9.5H6zM8.5 11V8a3.5 3.5 0 017 0v3M12 14.5v2.5",
  key: "M11.5 12a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM11.5 12H20M16.5 12v3M20 12v2.5",
  down: "M12 5v13.5M6 12.5l6 6 6-6",
} as const;

function Ico({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("zp-ui__ico", className)} focusable="false">
      <path d={ICONS[name]} pathLength={name === "check" ? 1 : undefined} fill="none" stroke="currentColor" strokeWidth={name === "check" ? 3 : 1.9} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Qr({ className }: P) {
  return (
    <svg viewBox="0 0 21 21" className={className} shapeRendering="crispEdges" focusable="false">
      <path d={qrPath()} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** A short pass id: "···· cd8c". */
function No({ id, hot }: { id: string; hot?: boolean }) {
  return <span className="zp-ui__no">···· {hot ? <b>{id}</b> : id}</span>;
}

/** One floating layer; `i` offsets its idle float so layers never bob as one block. */
function Layer({ i, className, children }: { i: number; className: string; children: ReactNode }) {
  return (
    <span className={cx("zp-ui__layer", className)} style={{ "--i": i } as React.CSSProperties}>
      {children}
    </span>
  );
}

/** A number that ticks over during the card's moment: the old value rolls out, the new one rolls in. */
function Swap({ was, now }: { was: string; now: string }) {
  return (
    <span className="zp-ui__swap">
      <span className="zp-ui__was">{was}</span>
      <span className="zp-ui__now">{now}</span>
    </span>
  );
}

const ENTRIES = [
  { no: LAST, at: "19:02" },
  { no: "71f0", at: "19:01" },
  { no: "9a3e", at: "18:58" },
] as const;

/** Билеты: the door checker's phone. It scans the guest's pass, goes green, seats tick to 42 / 60, the entry joins the list. */
export function TicketsArt({ className }: P) {
  const t = useTranslations("landingArt");
  return (
    <UiArt className={cx("zp-ui--tickets", className)}>
      <i className="zp-ui__rings" />
      <Layer i={0} className="zp-uit__phonePos">
        <span className="zp-uit__phone">
          <span className="zp-uit__screen">
            <span className="zp-uit__go">
              <i className="zp-uit__island" />
              <span className="zp-uit__ok"><Ico name="check" /></span>
              <b>{t("comeIn")}</b>
              <No id={LAST} hot />
              <span className="zp-uit__cam">
                <span className="zp-uit__finder">
                  <Qr />
                  <i className="zp-uit__scan" />
                </span>
              </span>
            </span>
            <span className="zp-uit__sheet">
              <span className="zp-uit__seats">
                <span className="zp-uit__count">
                  <b><Swap was="41" now="42" /></b>
                  <small>/ 60</small>
                </span>
                <span className="zp-ui__avas"><i /><i /><i /><i /></span>
                <span className="zp-ui__meter"><i /></span>
              </span>
              <span className="zp-uit__list">
                <span className="zp-uit__rows">
                  {ENTRIES.map((r, i) => (
                    <span key={r.no} className={cx("zp-uit__row", i === 0 && "zp-uit__row--new")}>
                      <i><Ico name="check" /></i>
                      <No id={r.no} hot={i === 0} />
                      <em>{r.at}</em>
                    </span>
                  ))}
                </span>
              </span>
            </span>
          </span>
        </span>
      </Layer>
      <Layer i={1} className="zp-uit__passPos">
        <span className="zp-ui__card zp-uit__pass">
          <span className="zp-uit__head">
            <LogoMark className="zp-uit__mark" />
            <span className="zp-ui__lines"><i style={{ width: "82%" }} /><i style={{ width: "54%" }} /></span>
          </span>
          <i className="zp-uit__perf" />
          <span className="zp-uit__foot">
            <span className="zp-uit__num">3766 1418<br />5395 <b>{LAST}</b></span>
            <span className="zp-uit__qr">
              <Qr />
              <span className="zp-uit__qrOk"><Ico name="check" /></span>
            </span>
          </span>
        </span>
      </Layer>
      <Layer i={2} className="zp-uit__toastPos">
        <span className="zp-ui__toast zp-uit__toast">
          <span className="zp-ui__dot zp-ui__dot--green"><Ico name="check" /></span>
          <span className="zp-ui__toastText">
            <b>{t("entryOk")}</b>
            <No id={LAST} hot />
          </span>
        </span>
      </Layer>
    </UiArt>
  );
}

const LESSONS = [
  { kind: "done", w: "70%", len: "08:12" },
  { kind: "done", w: "58%", len: "10:05" },
  { kind: "now", w: "82%", len: "12:40" },
  { kind: "next", w: "64%", len: "09:30" },
] as const;

/** Курсы: a lesson page. A cursor clicks the locked player, the pass opens it, the toast says so, the lesson plays. */
export function CourseArt({ className }: P) {
  const t = useTranslations("landingArt");
  return (
    <UiArt className={cx("zp-ui--course", className)}>
      <i className="zp-ui__rings" />
      <Layer i={0} className="zp-uic__pagePos">
        <span className="zp-ui__card zp-uic__page">
          <span className="zp-uic__chrome">
            <i /><i /><i />
            <span className="zp-uic__url"><Ico name="unlock" /><span className="zp-ui__mono">/c/····<b>{LAST.slice(1)}</b></span></span>
          </span>
          <span className="zp-uic__player">
            <span className="zp-uic__play"><Ico name="play" /></span>
            <span className="zp-uic__time">12:40</span>
            <span className="zp-uic__bar"><i /></span>
            <span className="zp-uic__lock"><span><Ico name="lock" /></span></span>
          </span>
          <span className="zp-uic__list">
            {LESSONS.map((l) => (
              <span key={l.len} className={cx("zp-uic__row", `zp-uic__row--${l.kind}`)}>
                <i>{l.kind !== "next" && <Ico name={l.kind === "now" ? "play" : "check"} />}</i>
                <span className="zp-ui__lines"><i style={{ width: l.w }} /></span>
                <em>{l.len}</em>
              </span>
            ))}
          </span>
          <span className="zp-uic__cursor"><Ico name="cursor" /></span>
        </span>
      </Layer>
      <Layer i={1} className="zp-uic__keyPos">
        <span className="zp-ui__chip zp-ui__chip--ink zp-uic__key"><Ico name="key" /><No id={LAST} hot /></span>
      </Layer>
      <Layer i={2} className="zp-uic__toastPos">
        <span className="zp-ui__toast zp-uic__toast">
          <span className="zp-ui__dot zp-ui__dot--green"><Ico name="unlock" /></span>
          <span className="zp-ui__toastText">
            <b>{t("unlocked")}</b>
            <No id={LAST} hot />
          </span>
        </span>
      </Layer>
    </UiArt>
  );
}

const FEED = [
  { no: LAST, amt: "0.05" },
  { no: "71f0", amt: "0.20" },
  { no: "9a3e", amt: "0.01" },
  { no: "4b72", amt: "0.10" },
  { no: "e05d", amt: "0.02" },
] as const;

/** Donations per day, as a share of the best day; the last bar is today and grows when the new one lands. */
const DAYS = [34, 52, 28, 66, 44, 82, 58, 96] as const;

/** Сборы: the public fundraiser dashboard. A donation lands (toast, feed, today's bar, the goal), spends sit in the open. */
export function FundArt({ className }: P) {
  const t = useTranslations("landingArt");
  const num = useNum();
  return (
    <UiArt className={cx("zp-ui--fund", className)}>
      <i className="zp-ui__rings" />
      <Layer i={0} className="zp-uif__panelPos">
        <span className="zp-ui__card zp-uif__panel">
          <span className="zp-uif__stat">
            <span className="zp-uif__top">
              <span className="zp-uif__sum"><b><Swap was={num("3.37")} now={num("3.42")} /></b> / 5 ZEC</span>
              <span className="zp-ui__badge zp-ui__badge--green"><Swap was="67%" now="68%" /></span>
            </span>
            <span className="zp-uif__goal"><i /></span>
            <span className="zp-uif__chart">
              {DAYS.map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </span>
          </span>
          <span className="zp-uif__feed">
            <span className="zp-uif__rows">
              {FEED.map((r, i) => (
                <span key={r.no} className={cx("zp-uif__row", i === 0 && "zp-uif__row--new")}>
                  <i className="zp-ui__ava" data-n={i} />
                  <No id={r.no} hot={i === 0} />
                  <strong>+{num(r.amt)} ZEC</strong>
                </span>
              ))}
            </span>
          </span>
        </span>
      </Layer>
      <Layer i={1} className="zp-uif__spendPos">
        <span className="zp-ui__card zp-ui__card--ink zp-uif__spend">
          <span className="zp-uif__spendHead">
            <b>{t("spends")}</b>
            <span className="zp-ui__badge zp-ui__badge--mint"><Ico name="globe" />{t("public")}</span>
          </span>
          <span className="zp-uif__spendRow">
            <span className="zp-ui__tile"><Ico name="receipt" /></span>
            <span>{t("spendHosting")}</span>
            <em>−{num("1.2")} ZEC</em>
          </span>
          <span className="zp-uif__spendRow">
            <span className="zp-ui__tile"><Ico name="receipt" /></span>
            <span>{t("spendPrint")}</span>
            <em>−{num("0.4")} ZEC</em>
          </span>
        </span>
      </Layer>
      <Layer i={2} className="zp-uif__toastPos">
        <span className="zp-ui__toast zp-uif__toast">
          <span className="zp-uif__in"><Ico name="down" /></span>
          <span className="zp-ui__toastText">
            <b>+{num("0.05")} ZEC</b>
            <span><No id={LAST} hot /> · 19:02</span>
          </span>
        </span>
      </Layer>
    </UiArt>
  );
}

export type MoreKind = "stream" | "membership" | "gift" | "telegram";

/** Small vignettes for the "more uses" cards: an OBS alert, a membership card, a gift link, a Telegram bill. */
export function MoreArt({ kind, className }: P & { kind: MoreKind }) {
  const t = useTranslations("landingArt");
  const num = useNum();
  const cls = cx("zp-ui--more", `zp-ui--${kind}`, className);
  if (kind === "stream")
    return (
      <UiArt className={cls}>
        <span className="zp-uis__screen">
          <span className="zp-uis__live"><i />LIVE</span>
          <span className="zp-uis__cam" />
          <span className="zp-uis__alert">
            <b>+{num("0.05")} ZEC</b>
            <No id={LAST} hot />
          </span>
        </span>
      </UiArt>
    );
  if (kind === "membership")
    return (
      <UiArt className={cls}>
        <span className="zp-ui__card zp-uim__card">
          <span className="zp-uim__head">
            <span className="zp-uim__logo"><LogoMark className="zp-uim__mark" /></span>
            <span className="zp-ui__lines"><i style={{ width: "86%" }} /><i style={{ width: "54%" }} /></span>
          </span>
          <span className="zp-uim__row">
            <Ico name="calendar" />
            <span className="zp-uim__until">{t("until")}</span>
          </span>
          <span className="zp-uim__days"><i /></span>
        </span>
        <span className="zp-ui__chip zp-ui__chip--gold zp-uim__renew"><Ico name="renew" />{t("renew")}</span>
      </UiArt>
    );
  if (kind === "gift")
    return (
      <UiArt className={cls}>
        <span className="zp-ui__card zp-uig__card">
          <span className="zp-uig__cover"><Ico name="gift" /></span>
          <span className="zp-uig__body">
            <b>{t("gift")}</b>
            <span className="zp-ui__lines"><i style={{ width: "90%" }} /><i style={{ width: "60%" }} /></span>
          </span>
        </span>
        <span className="zp-ui__chip zp-uig__link"><Ico name="link" /><span className="zp-ui__mono">/gift/····<b>{LAST.slice(2)}</b></span></span>
      </UiArt>
    );
  return (
    <UiArt className={cls}>
      <span className="zp-uitg__chat">
        <span className="zp-uitg__bubble">
          <b>{t("dinner")}</b>
          <span className="zp-uitg__sum">20 000 ₸</span>
          <span className="zp-uitg__shares">
            {["7c2e", "a91f", "03bd", LAST].map((id) => (
              <i key={id}><Ico name="check" /></i>
            ))}
          </span>
        </span>
      </span>
    </UiArt>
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
