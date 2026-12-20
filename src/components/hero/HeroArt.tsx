"use client";
// The landing hero art: one product vignette per thing a ZPass can be, in step with the rotating headline. Each is a
// crisp fragment of product UI on the gold hero: a feature label on top, one main mockup, and one or two floating
// notification cards, over faint concentric rings.
//   ticket      the pass with its QR, scanned and checked in at the door
//   donation    a live stream, the on-screen alert and the chat
//   course      a locked lesson that the pass opens, then plays
//   membership  a club card: one click on Renew and "valid until" moves a month
//   fundraiser  the goal, the public feed of contributions and a spend
//   split       a bill split four ways, the last share paid with one click
// People are pass numbers only, never names.
//
// Contract: `active` indexes HERO_SCENES. The headline owns the timer and passes it; without it, HeroArt runs its
// own clock (HERO_SCENE_MS) so it can be previewed alone. Reduced motion pins the ticket scene and stops cycling.
// Off-screen or in a hidden tab, the clock and every CSS animation pause. All scenes live in one fixed box, so
// switching never shifts layout. CSS does the choreography (HeroArt.module.css); the only JS motion is the numbers
// that count up (Count).
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LogoMark, qrPath } from "@/components/art";
import { cx } from "@/components/ui/cx";
import { HERO_SCENES, HERO_SCENE_MS, sceneAt, type HeroScene } from "./scenes";
import s from "./HeroArt.module.css";

const LAST = "cd8c";
// Everyone in the art is a short pass id. The last one is "you": it pays on the beat.
const IDS = ["7c2e", "a91f", "03bd", LAST] as const;
/** How long the leaving scene keeps its end state while it fades, so nothing snaps back mid-exit. */
const EXIT_MS = 450;

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReduced = () => window.matchMedia(REDUCED).matches;

/** True while the element is on screen and the tab is visible. */
function useRunning(ref: React.RefObject<HTMLElement | null>) {
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    const on = () => setTabVisible(document.visibilityState === "visible");
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return onScreen && tabVisible;
}

const NUM = /\d+(?:[.,]\d+)?/g;

/**
 * One frame of a count-up between two localized strings ("2,9 из 5 ZEC" → "3,4 из 5 ZEC"): every number in `to`
 * is interpolated from the number at the same place in `from`, keeping `to`'s decimals and decimal mark.
 */
export function countFrame(from: string, to: string, progress: number): string {
  const p = Math.min(1, Math.max(0, progress));
  const a = from.match(NUM) ?? [];
  const b = to.match(NUM) ?? [];
  if (p >= 1 || a.length !== b.length) return p >= 1 ? to : from;
  let k = 0;
  return to.replace(NUM, (end) => {
    const start = a[k++];
    if (start === end) return end;
    const mark = end.includes(",") ? "," : ".";
    const decimals = (end.split(/[.,]/)[1] ?? "").length;
    const x = parseFloat(start.replace(",", "."));
    const y = parseFloat(end.replace(",", "."));
    return (x + (y - x) * p).toFixed(decimals).replace(".", mark);
  });
}

/** A number that counts up once its scene is on. Its resting text is the final value. */
function Count({ from, to, on, delay = 1150, dur = 900, className }: { from: string; to: string; on: boolean; delay?: number; dur?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !on || getReduced()) return;
    el.textContent = from;
    let raf = 0;
    let t0 = 0;
    const tick = (now: number) => {
      t0 ||= now;
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = countFrame(from, to, 1 - Math.pow(1 - p, 4));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    const timer = window.setTimeout(() => (raf = requestAnimationFrame(tick)), delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      el.textContent = to;
    };
  }, [on, from, to, delay, dur]);
  return <span ref={ref} className={cx(s.count, className)}>{to}</span>;
}

/**
 * One layer of a scene. `i` is its place in the entrance stagger, `d` its depth: how far it travels on enter and
 * exit, a small parallax. The inner box carries the idle float, so children are free to run their own animations.
 */
function Part({ i, d, className, children }: { i: number; d: number; className?: string; children?: ReactNode }) {
  return (
    <div className={cx(s.part, className)} style={{ "--i": i, "--d": d } as CSSProperties}>
      <div className={s.fl}>{children}</div>
    </div>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx(s.tick, className)} focusable="false">
      <path d="M5.5 12.5l4.2 4.2 8.8-9.4" pathLength="1" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Qr() {
  return (
    <svg viewBox="0 0 21 21" shapeRendering="crispEdges" focusable="false">
      <path d={qrPath()} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

// One icon family: 24-px grid, 2-px round stroke.
const ICONS = {
  ticket: "M2 9a3 3 0 010 6v2a2 2 0 002 2h16a2 2 0 002-2v-2a3 3 0 010-6V7a2 2 0 00-2-2H4a2 2 0 00-2 2zM13 5v2M13 17v2M13 11v2",
  donation: "M4 6h10a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zM16 10.5l5.2-3.1a.5.5 0 01.8.4v8.4a.5.5 0 01-.8.4L16 13.5",
  course: "M21.4 10.9a1 1 0 000-1.8l-8.6-3.9a2 2 0 00-1.6 0L2.6 9.1a1 1 0 000 1.8l8.6 3.9a2 2 0 001.6 0zM22 10v6M6 12.5V16a6 3 0 0012 0v-3.5",
  membership: "M3.85 8.62a4 4 0 014.78-4.77 4 4 0 016.74 0 4 4 0 014.78 4.78 4 4 0 010 6.74 4 4 0 01-4.77 4.78 4 4 0 01-6.75 0 4 4 0 01-4.78-4.77 4 4 0 010-6.76zM9 12l2 2 4-4",
  fundraiser: "M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0016.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4 3 5.5l7 7z",
  split: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
  lock: "M5 11h14a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a2 2 0 012-2zM7 11V7a5 5 0 0110 0v4",
  unlock: "M5 11h14a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a2 2 0 012-2zM7 11V7a5 5 0 019.9-1",
  receipt: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1zM16 8H8M16 12H8M13 16H8",
  calendar: "M8 2v4M16 2v4M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM3 10h18",
  bell: "M10.3 21a2 2 0 003.4 0M3.3 15.3A1 1 0 004 17h16a1 1 0 00.7-1.7C19.4 14 18 12.5 18 8A6 6 0 006 8c0 4.5-1.4 6-2.7 7.3",
  eye: "M2.1 12.3a1 1 0 010-.6 10.75 10.75 0 0119.8 0 1 1 0 010 .6 10.75 10.75 0 01-19.8 0M12 15a3 3 0 100-6 3 3 0 000 6z",
  send: "M14.5 21.7a.5.5 0 00.9 0l6.5-19a.5.5 0 00-.6-.6l-19 6.5a.5.5 0 000 .9l7.9 3.2a2 2 0 011.1 1.1zM21.9 2.1L10.9 13.1",
  user: "M19 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
} as const;

function Ico({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx(s.ico, className)} focusable="false">
      <path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** An avatar chip: the first two characters of a pass id on one of five colours. Never a face or a name. */
function Ava({ id, className }: { id: string; className?: string }) {
  const tone = id === LAST ? "you" : `c${IDS.indexOf(id as (typeof IDS)[number]) % 3}`;
  return <span className={cx(s.ava, s[`ava_${tone}`], className)}>{id.slice(0, 2)}</span>;
}

function No({ id = LAST }: { id?: string }) {
  return (
    <span className={s.mono}>
      <i className={s.dots4} />
      {id === LAST ? <b>{id}</b> : id}
    </span>
  );
}

/** The feature label on top of every scene, like a product tour: icon tile + the pass type. */
function Label({ scene }: { scene: HeroScene }) {
  const t = useTranslations("hero");
  return (
    <Part i={0} d={-6} className={s.labelPos}>
      <span className={s.label}>
        <span className={s.labelIco}><Ico name={scene} /></span>
        {t(`${scene}.kind`)}
      </span>
    </Part>
  );
}

/** A notification card that springs in on the beat: an icon or a tick that draws, the pass number, one line. */
function Toast({ title, sub, tone = "green", icon }: { title: ReactNode; sub: ReactNode; tone?: "green" | "gold"; icon?: keyof typeof ICONS }) {
  return (
    <Part i={3} d={0} className={s.toastPos}>
      <span className={cx(s.toast, s[`toast_${tone}`])}>
        <span className={s.toastIco}>{icon ? <Ico name={icon} /> : <Check />}</span>
        <span className={s.toastText}>
          <b>{title}</b>
          <span>{sub}</span>
        </span>
      </span>
    </Part>
  );
}

/** A primary button the pointer presses: ink with an arrow, then green with a tick that draws. */
function Button({ children }: { children: ReactNode }) {
  return (
    <span className={s.btn}>
      {children}
      <span className={s.btnSlot}>
        <svg viewBox="0 0 24 24" className={s.btnGo} focusable="false">
          <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <Check />
      </span>
    </span>
  );
}

/** The demo pointer. It rests on its target; the scene's CSS flies it in from --cx/--cy and presses on the beat. */
function Cursor({ className }: { className?: string }) {
  return (
    <div className={cx(s.cursorPos, className)}>
      <span className={s.cursor}>
        <i className={s.ripple} />
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M5 3.2l14 7.9-6.2 1.7-2.8 6z" fill="#17150f" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}

type SceneProps = { on: boolean };

function TicketScene() {
  const t = useTranslations("hero.ticket");
  const h = useTranslations("hero");
  return (
    <>
      <Label scene="ticket" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.pass}>
          <div className={s.passBody}>
            <div className={s.passTop}>
              <LogoMark className={s.passMark} />
              <span className={s.passKind}>{t("kind")}</span>
              <span className={s.passPaid}><i />{t("status")}</span>
            </div>
            <span className={s.passTitle}>{t("title")}</span>
            <span className={s.passMeta}>{t("meta")}</span>
          </div>
          <div className={s.passStub}>
            <span className={s.passId}>
              <small>{h("yours")}</small>
              <span className={s.passNo}>3766 1418 5395 <b>{LAST}</b></span>
            </span>
            <span className={s.qr}>
              <Qr />
              <i className={s.scan} />
              <span className={s.qrOk}><Check /></span>
            </span>
          </div>
        </div>
      </Part>
      <Part i={2} d={16} className={s.chipPos}>
        <span className={s.chip}>
          <span className={s.stack}>{IDS.map((id) => <Ava key={id} id={id} />)}</span>
          <b className={s.roll}><span className={s.before}>41</span><span className={s.after}>42</span></b>
          <small>/ 60</small>
        </span>
      </Part>
      <Toast title={<><No /> · 19:02</>} sub={t("done")} />
    </>
  );
}

function DonationScene({ on }: SceneProps) {
  const t = useTranslations("hero.donation");
  const amount = t("amount");
  return (
    <>
      <Label scene="donation" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={cx(s.card, s.stream)}>
          <div className={s.video}>
            <span className={s.videoTop}>
              <span className={s.live}><i />{t("live")}</span>
              <span className={s.videoTitle}>{t("title")}</span>
              <span className={s.viewers}><Ico name="eye" />128</span>
            </span>
            <span className={s.cam}><Ico name="user" /></span>
            <span className={s.alert}>
              <span className={s.alertCoin}><LogoMark /></span>
              <span className={s.alertText}>
                <b><Count from={amount.replace(/\d/g, "0")} to={amount} on={on} delay={1150} dur={700} /></b>
                <span>{t("message")}</span>
              </span>
            </span>
          </div>
        </div>
      </Part>
      <Part i={2} d={16} className={s.chatPos}>
        <div className={cx(s.card, s.chat)}>
          <span className={cx(s.win, s.list)}>
            <span className={s.row}><Ava id="03bd" /><No id="03bd" /><span className={s.chatMsg}>gm</span></span>
            <span className={s.row}><Ava id="7c2e" /><No id="7c2e" /><span className={s.chatMsg}>gg wp</span></span>
            <span className={s.row}><Ava id="a91f" /><No id="a91f" /><span className={s.chatMsg}>o7</span></span>
            <span className={cx(s.row, s.rowNew)}><Ava id={LAST} /><No /><strong>{amount}</strong></span>
          </span>
        </div>
      </Part>
      <Toast title={<No />} sub={t("done")} tone="gold" icon="bell" />
    </>
  );
}

function CourseScene() {
  const t = useTranslations("hero.course");
  const h = useTranslations("hero");
  return (
    <>
      <Label scene="course" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={cx(s.card, s.lesson)}>
          <div className={s.player}>
            <span className={s.playBtn}><svg viewBox="0 0 24 24" focusable="false"><path d="M9 6.5v11l9-5.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg></span>
            <span className={s.time}>04:12</span>
            <span className={s.bar}><i /></span>
            <span className={s.veil}><span className={s.veilLock}><Ico name="lock" /></span></span>
          </div>
          <div className={s.lessonBody}>
            <span className={s.lessonHead}>
              <b className={s.h}>{t("title")}</b>
              <span className={s.monoSm}>3/8</span>
            </span>
            <span className={s.sub}>{t("meta")}</span>
            <span className={s.steps}>
              <i className={s.stepDone} /><i className={s.stepDone} /><i className={s.stepNow}><b /></i><i /><i /><i /><i /><i />
            </span>
          </div>
        </div>
      </Part>
      <Part i={2} d={16} className={s.chipPos}>
        <span className={cx(s.chip, s.keyChip)}>
          <span className={s.keyMark}><LogoMark /></span>
          <span className={s.keyText}>
            <small>{h("yours")}</small>
            <No />
          </span>
        </span>
      </Part>
      <Toast title={<No />} sub={t("done")} icon="unlock" />
      <Cursor className={s.cursorCourse} />
    </>
  );
}

function MembershipScene() {
  const t = useTranslations("hero.membership");
  return (
    <>
      <Label scene="membership" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={cx(s.card, s.member)}>
          <div className={s.memberHead}>
            <span className={s.clubAva}><LogoMark /></span>
            <span className={s.memberName}>
              <b className={s.h}>{t("title")}</b>
              <No />
            </span>
          </div>
          <div className={s.field}>
            <Ico name="calendar" />
            <span className={s.swap}>
              <span className={s.before}>{t("meta")}</span>
              <span className={cx(s.after, s.good)}>{t("metaAfter")}</span>
            </span>
          </div>
          <span className={s.days}><i /></span>
          <div className={s.memberFoot}>
            <span className={cx(s.swap, s.pills)}>
              <span className={cx(s.pill, s.pillWarn, s.before)}>{t("status")}</span>
              <span className={cx(s.pill, s.pillOk, s.after)}><i />{t("active")}</span>
            </span>
            <Button>{t("action")}</Button>
          </div>
        </div>
      </Part>
      <Toast title={<No />} sub={t("done")} />
      <Cursor className={s.cursorMember} />
    </>
  );
}

// The public feed, newest first. Your contribution arrives on top and pushes the oldest one out of the window.
const FEED = [
  { id: "a91f", amt: "0.20" },
  { id: "7c2e", amt: "0.02" },
  { id: "03bd", amt: "0.10" },
] as const;

function FundraiserScene({ on }: SceneProps) {
  const t = useTranslations("hero.fundraiser");
  const amount = t("amount");
  const mark = amount.includes(",") ? "," : ".";
  return (
    <>
      <Label scene="fundraiser" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={cx(s.card, s.fund)}>
          <b className={s.h}>{t("title")}</b>
          <div className={s.fundSum}>
            <Count className={s.sub} from={t("raised")} to={t("raisedAfter")} on={on} />
            <Count className={s.pct} from="58%" to="68%" on={on} />
          </div>
          <span className={s.goal}><i /></span>
          <span className={cx(s.win, s.feed)}>
            <span className={s.list}>
              <span className={cx(s.row, s.rowNew)}><Ava id={LAST} /><No /><strong>{amount}</strong></span>
              {FEED.map((r) => (
                <span key={r.id} className={s.row}><Ava id={r.id} /><No id={r.id} /><strong>+{r.amt.replace(".", mark)} ZEC</strong></span>
              ))}
            </span>
          </span>
        </div>
      </Part>
      <Part i={2} d={16} className={s.chipPos}>
        <span className={cx(s.chip, s.spend)}>
          <span className={s.spendIco}><Ico name="receipt" /></span>
          {t("done")}
        </span>
      </Part>
      <Toast title={amount} sub={t("status")} tone="gold" />
    </>
  );
}

function SplitScene() {
  const t = useTranslations("hero.split");
  return (
    <>
      <Label scene="split" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={cx(s.card, s.bill)}>
          <div className={s.billHead}>
            <span className={s.tg}><Ico name="send" /></span>
            <span className={s.billName}>
              <b className={s.h}>{t("title")}</b>
              <span className={s.swap}>
                <span className={cx(s.sub, s.before)}>{t("status")}</span>
                <span className={cx(s.sub, s.after, s.good)}>{t("done")}</span>
              </span>
            </span>
          </div>
          <div className={s.segRow}>
            <span className={s.segs}><i /><i /><i /><i /></span>
            <span className={s.total}>20 000 ₸</span>
          </div>
          <span className={s.shares}>
            {IDS.map((id) => (
              <span key={id} className={s.share}>
                <Ava id={id} />
                <No id={id} />
                <span className={s.shareAmt}>5 000 ₸</span>
                <span className={s.shareTick}><Check /></span>
              </span>
            ))}
          </span>
          <Button>{t("action")}</Button>
        </div>
      </Part>
      <Toast title={<No />} sub={t("toast")} />
      <Cursor className={s.cursorSplit} />
    </>
  );
}

const SCENES: Record<HeroScene, (p: SceneProps) => ReactNode> = {
  ticket: TicketScene,
  donation: DonationScene,
  course: CourseScene,
  membership: MembershipScene,
  fundraiser: FundraiserScene,
  split: SplitScene,
};

export function HeroArt({ active, className }: { active?: number; className?: string }) {
  const t = useTranslations("hero");
  const root = useRef<HTMLDivElement>(null);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const running = useRunning(root);
  const [own, setOwn] = useState(0);
  const selfTimed = active === undefined;

  useEffect(() => {
    if (!selfTimed || reduced || !running) return;
    const id = window.setInterval(() => setOwn((i) => i + 1), HERO_SCENE_MS);
    return () => window.clearInterval(id);
  }, [selfTimed, reduced, running]);

  const scene = sceneAt(reduced ? 0 : (active ?? own));

  // The scene that just left keeps its end state (data-out) while it fades out.
  const [shown, setShown] = useState(scene);
  const [out, setOut] = useState<HeroScene | null>(null);
  if (shown !== scene) {
    setOut(shown);
    setShown(scene);
  }
  useEffect(() => {
    if (!out) return;
    const id = window.setTimeout(() => setOut(null), EXIT_MS);
    return () => window.clearTimeout(id);
  }, [out]);

  return (
    <div
      ref={root}
      className={cx(s.root, className)}
      data-scene={scene}
      data-paused={!running || undefined}
      role="img"
      aria-label={t("label")}
    >
      <div className={s.stage} aria-hidden>
        <i className={s.rings} />
        {HERO_SCENES.map((k) => {
          const Scene = SCENES[k];
          return (
            <div key={k} className={cx(s.scene, s[k])} data-on={k === scene || undefined} data-out={k === out || undefined} data-live={k === scene || k === out || undefined}>
              <Scene on={k === scene} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
