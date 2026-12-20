"use client";
// The landing hero art: one product vignette per thing a ZPass can be, in step with the rotating headline. Each is a
// crisp fragment of ZPass's own UI on the gold hero, a feature label on top and a notification card that slides in
// on the beat. ticket: the pass with its QR, checked in at the door. donation: a stream with an OBS alert and the
// chat. course: a lesson that the pass opens. membership: a club card whose "valid until" extends. fundraiser: the
// goal, the public feed and a spend. split: a Telegram bill split four ways. Pass numbers only, never names.
//
// Contract: `active` indexes HERO_SCENES. The headline owns the timer and passes it; without it, HeroArt runs its
// own clock (HERO_SCENE_MS) so it can be previewed alone. Reduced motion pins the ticket scene and stops cycling.
// Off-screen or in a hidden tab, the clock and every CSS animation pause. All scenes live in one fixed box, so
// switching never shifts layout. CSS does the choreography (HeroArt.module.css).
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LogoMark, qrPath } from "@/components/art";
import { cx } from "@/components/ui/cx";
import { HERO_SCENES, HERO_SCENE_MS, sceneAt, type HeroScene } from "./scenes";
import s from "./HeroArt.module.css";

const LAST = "cd8c";
// Split-bill shares are shown as short pass ids, never names. The last one pays on the beat.
const SHARES = ["7c2e", "a91f", "03bd", LAST] as const;

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

/** One layer of a scene. `i` is its place in the stagger, `d` its depth (parallax distance on enter and exit). */
function Part({ i, d, className, children }: { i: number; d: number; className?: string; children?: ReactNode }) {
  return (
    <div className={cx(s.part, className)} style={{ "--i": i, "--d": d } as CSSProperties}>
      {children}
    </div>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} focusable="false">
      <path d="M6 12.5l4 4 8-9" pathLength="1" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Qr({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 21 21" className={className} shapeRendering="crispEdges" focusable="false">
      <path d={qrPath()} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

// 24-px stroke icons for the feature labels and toasts.
const ICONS = {
  ticket: "M4 7.5A1.5 1.5 0 015.5 6h13A1.5 1.5 0 0120 7.5V10a2 2 0 000 4v2.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 16.5V14a2 2 0 000-4zM14.5 6v12",
  donation: "M4 6.5h16v10H4zM9 20h6M12 16.5V20M10.5 9.5v4l3.5-2z",
  course: "M5 5.5h14v10H5zM3 18.5h18M10.5 8.5v4l3.5-2z",
  membership: "M5 6.5h14v12H5zM5 10.5h14M9 4.5v4M15 4.5v4",
  fundraiser: "M12 19s-7-4.2-7-9.2A3.8 3.8 0 0112 7.6a3.8 3.8 0 017 2.2c0 5-7 9.2-7 9.2z",
  split: "M8.5 11a3 3 0 100-6 3 3 0 000 6zM3.5 19c.5-3.2 2.4-5 5-5s4.5 1.8 5 5M16 11a2.5 2.5 0 100-5M15.5 14c2.4 0 4.2 1.7 4.8 5",
  unlock: "M7 11V8a5 5 0 019.6-1.9M5.5 11h13v9h-13zM12 14.5v2",
  receipt: "M6.5 3.5h11v17l-2.2-1.5-2 1.5-2.1-1.5-2.2 1.5-2.5-1.5zM9.5 8h5M9.5 11.5h5",
  cursor: "M5 3l13 7.5-5.6 1.4 3.3 6.3-2.4 1.2-3.3-6.3L5.5 17z",
} as const;

function Ico({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx(s.ico, className)} focusable="false">
      <path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The feature label on top of every scene, like a product tour: icon tile + the pass type. */
function Label({ scene }: { scene: HeroScene }) {
  const t = useTranslations("hero");
  return (
    <Part i={0} d={4} className={s.labelPos}>
      <span className={s.label}>
        <span className={s.labelIco}><Ico name={scene} /></span>
        {t(`${scene}.kind`)}
      </span>
    </Part>
  );
}

/** A notification card that slides in on the beat: the pass number (never a name), a line, and a tick. */
function Toast({ title, sub, tone = "green", icon, className, i = 3 }: { title: ReactNode; sub: ReactNode; tone?: "green" | "gold" | "ink"; icon?: keyof typeof ICONS; className?: string; i?: number }) {
  return (
    <Part i={i} d={16} className={className}>
      <span className={cx(s.toast, s.beatIn)}>
        <span className={cx(s.toastIco, s[`tone_${tone}`])}>{icon ? <Ico name={icon} /> : <Check className={s.tick} />}</span>
        <span className={s.toastText}>
          <b>{title}</b>
          <span>{sub}</span>
        </span>
      </span>
    </Part>
  );
}

const NO = <span className={s.mono}>···· <b>{LAST}</b></span>;

function TicketScene() {
  const t = useTranslations("hero.ticket");
  return (
    <>
      <Label scene="ticket" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.pass}>
          <div className={s.passTop}>
            <LogoMark className={s.passMark} />
            <span className={s.passKind}>{t("kind")}</span>
          </div>
          <span className={s.passTitle}>{t("title")}</span>
          <span className={s.passMeta}>{t("meta")}</span>
          <div className={s.passPerf} />
          <div className={s.passFoot}>
            <span className={s.passNo}>3766 1418 5395 <b>{LAST}</b></span>
            <span className={s.qr}>
              <Qr />
              <i className={s.scan} />
              <span className={s.qrOk}><Check className={s.tick} /></span>
            </span>
          </div>
        </div>
      </Part>
      <Part i={2} d={12} className={s.statPos}>
        <span className={s.stat}>
          <span className={s.dots}><i /><i /><i /><i /></span>
          <b className={s.swap}><span className={s.before}>41</span><span className={s.after}>42</span></b>
          <small>/ 60</small>
        </span>
      </Part>
      <Toast className={s.toastPos} title={<>{NO} · 19:02</>} sub={t("done")} />
    </>
  );
}

function DonationScene() {
  const t = useTranslations("hero.donation");
  return (
    <>
      <Label scene="donation" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.stream}>
          <span className={s.live}><i />{t("live")}</span>
          <span className={s.streamTitle}>{t("title")}</span>
          <span className={s.cam} />
          <span className={cx(s.obs, s.beatPop)}>
            <b>{t("amount")}</b>
            <span>{t("message")}</span>
          </span>
        </div>
      </Part>
      <Part i={2} d={14} className={s.chatPos}>
        <div className={s.chat}>
          <span className={s.chatRow}><i style={{ background: "#2F93D9" }} /><span className={s.mono}>···· 7c2e</span><em style={{ width: "40%" }} /></span>
          <span className={s.chatRow}><i style={{ background: "#9B6BDF" }} /><span className={s.mono}>···· a91f</span><em style={{ width: "28%" }} /></span>
          <span className={cx(s.chatRow, s.chatNew, s.beatIn)}><i /><span className={s.mono}>···· <b>{LAST}</b></span><strong>{t("amount")}</strong></span>
        </div>
      </Part>
      <Toast className={s.toastPos} title={NO} sub={t("done")} tone="gold" />
    </>
  );
}

function CourseScene() {
  const t = useTranslations("hero.course");
  return (
    <>
      <Label scene="course" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.page}>
          <div className={s.player}>
            <span className={s.lockVeil}><Ico name="unlock" /></span>
            <span className={s.playBtn}><svg viewBox="0 0 24 24" focusable="false"><path d="M9 6.5v11l9-5.5z" fill="currentColor" /></svg></span>
            <span className={s.bar}><i /></span>
          </div>
          <span className={s.pageTitle}>{t("title")}</span>
          <span className={s.pageMeta}>{t("meta")}</span>
          <span className={s.lessons}>
            <i className={s.done}><Check /></i><i className={s.done}><Check /></i><i className={s.now} /><i /><i /><i /><i /><i />
          </span>
        </div>
      </Part>
      <Part i={2} d={18} className={s.cursorPos}>
        <span className={s.cursor}><Ico name="cursor" /></span>
      </Part>
      <Toast className={s.toastPos} title={NO} sub={t("done")} icon="unlock" />
    </>
  );
}

function MembershipScene() {
  const t = useTranslations("hero.membership");
  return (
    <>
      <Label scene="membership" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.member}>
          <div className={s.memberHead}>
            <span className={s.clubAva}><LogoMark className={s.passMark} /></span>
            <span className={s.memberTitle}>{t("title")}</span>
          </div>
          <div className={s.memberRow}>
            <Ico name="membership" />
            <span className={s.swap}>
              <span className={s.before}>{t("meta")}</span>
              <span className={cx(s.after, s.extend)}>{t("metaAfter")}</span>
            </span>
          </div>
          <span className={s.days}><i /></span>
          <span className={s.memberFoot}>{NO}<span className={cx(s.pill, s.swap)}><span className={s.before}>{t("status")}</span><span className={cx(s.after, s.pillOk)}>✓</span></span></span>
        </div>
      </Part>
      <Toast className={s.toastPos} title={NO} sub={t("done")} />
    </>
  );
}

const FEED = [
  { no: "a3f1", amt: "0,02" },
  { no: "71f0", amt: "0,20" },
] as const;

function FundraiserScene() {
  const t = useTranslations("hero.fundraiser");
  return (
    <>
      <Label scene="fundraiser" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.fund}>
          <span className={s.fundTitle}>{t("title")}</span>
          <span className={cx(s.swap, s.fundSum)}>
            <span className={s.before}>{t("raised")}</span>
            <span className={cx(s.after, s.extend)}>{t("raisedAfter")}</span>
          </span>
          <span className={s.goal}><i /></span>
          <span className={s.feed}>
            <span className={cx(s.feedRow, s.feedNew, s.beatIn)}><i /><span className={s.mono}>···· <b>{LAST}</b></span><strong>{t("amount")}</strong></span>
            {FEED.map((r) => (
              <span key={r.no} className={s.feedRow}><i /><span className={s.mono}>···· {r.no}</span><strong>+{r.amt} ZEC</strong></span>
            ))}
          </span>
          <span className={s.spend}><Ico name="receipt" />{t("done")}</span>
        </div>
      </Part>
      <Toast className={s.toastPos} title={t("amount")} sub={t("status")} tone="gold" />
    </>
  );
}

function SplitScene() {
  const t = useTranslations("hero.split");
  return (
    <>
      <Label scene="split" />
      <Part i={1} d={10} className={s.mainPos}>
        <div className={s.tg}>
          <span className={s.tgHead}><i /><b /><em /></span>
          <div className={s.tgBody}>
            <div className={s.bubble}>
              <span className={s.bubbleTitle}>{t("title")}</span>
              <span className={s.bubbleSum}>20 000 ₸</span>
              {SHARES.map((sh) => (
                <span key={sh} className={s.shareRow}>
                  <span className={s.mono}>···· {sh === LAST ? <b>{sh}</b> : sh}</span>
                  <span className={s.shareAmt}>5 000 ₸</span>
                  <span className={s.shareTick}><Check className={s.tick} /></span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </Part>
      <Toast className={s.toastPos} title={NO} sub={t("done")} />
    </>
  );
}

const SCENES: Record<HeroScene, () => ReactNode> = {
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
            <div key={k} className={cx(s.scene, s[k])} data-on={k === scene || undefined}>
              <Scene />
            </div>
          );
        })}
      </div>
    </div>
  );
}
