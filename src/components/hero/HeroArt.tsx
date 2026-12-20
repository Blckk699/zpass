"use client";
// The landing hero art: one tilted pass that morphs through what a ZPass can be (ticket, donation, course,
// membership), in step with the rotating headline. The pass number stays, the name stays hidden, and each new
// title "decrypts" like a shielded memo. CSS does the motion; this file only picks the scene and the clock.
//
// Contract: `active` indexes HERO_SCENES. The headline owns the timer and passes it; without it, HeroArt runs its
// own clock (HERO_SCENE_MS) so it can be previewed alone. Reduced motion pins the ticket scene and stops cycling.
// Off-screen or in a hidden tab, the clock and every CSS animation pause.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Coin, LogoMark, Shield } from "@/components/art";
import { cx } from "@/components/ui/cx";
import { HERO_SCENES, HERO_SCENE_MS, sceneAt, scrambleFrame, type HeroScene } from "./scenes";
import s from "./HeroArt.module.css";

const NUMBER = ["3766", "1418", "5395", "cd8c"] as const;
const SCRAMBLE_MS = 650;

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

/**
 * Text that resolves out of hex noise each time `on` turns true, like a memo being decrypted. It writes the text
 * node directly from requestAnimationFrame, so there is no React render per frame and SSR gets the plain text.
 */
function Scramble({ text, on, motion }: { text: string; on: boolean; motion: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(on);
  useEffect(() => {
    const node = ref.current?.firstChild;
    const turnedOn = on && !was.current;
    was.current = on;
    if (!node || !turnedOn || !motion) return;
    const seed = Math.floor(Math.random() * 1e9);
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = (now - t0) / SCRAMBLE_MS;
      node.nodeValue = scrambleFrame(text, p, seed + Math.floor(p * 12));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      node.nodeValue = text;
    };
  }, [on, text, motion]);
  return <span ref={ref}>{text}</span>;
}

function PseudoQr() {
  // A QR-looking pattern (not a real code): three finder squares and a fixed scatter of modules.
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
    <svg viewBox="0 0 21 21" className={s.qr} shapeRendering="crispEdges" focusable="false">
      <path d={`${eye(0, 0)}${eye(14, 0)}${eye(0, 14)}${cells.join("")}`} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} focusable="false">
      <path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The square on the stub that changes per scene: QR, live stream, padlock, renewal ring. */
function Slot({ scene, live }: { scene: HeroScene; live: string }) {
  return (
    <div className={s.slot}>
      <div className={cx(s.layer, s.slotTicket)} data-on={scene === "ticket" || undefined}>
        <PseudoQr />
        <span className={s.checkin}><Check /></span>
      </div>
      <div className={cx(s.layer, s.slotLive)} data-on={scene === "donation" || undefined}>
        <span className={s.liveTag}><i />{live}</span>
        <span className={s.eq}><i /><i /><i /><i /><i /></span>
      </div>
      <div className={cx(s.layer, s.slotLock)} data-on={scene === "course" || undefined}>
        <svg viewBox="0 0 64 64" focusable="false">
          <path className={s.shackle} d="M21 30V21a11 11 0 0122 0v9" fill="none" stroke="#D8D2C2" strokeWidth="6" strokeLinecap="round" />
          <rect x="13" y="29" width="38" height="28" rx="8" fill="#F4B728" />
          <rect x="13" y="29" width="38" height="5" rx="2.5" fill="#FFE08A" opacity="0.7" />
          <circle cx="32" cy="41" r="4" fill="#17150F" />
          <path d="M30.5 43h3l1 7h-5z" fill="#17150F" />
        </svg>
      </div>
      <div className={cx(s.layer, s.slotRing)} data-on={scene === "membership" || undefined}>
        <svg viewBox="0 0 64 64" focusable="false">
          <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(248,245,236,0.14)" strokeWidth="6" />
          <circle className={s.ringArc} cx="32" cy="32" r="26" fill="none" strokeWidth="6" strokeLinecap="round" pathLength="100" transform="rotate(-90 32 32)" />
        </svg>
        <Check className={s.ringTick} />
      </div>
    </div>
  );
}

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

  const index = reduced ? 0 : (active ?? own);
  const scene = sceneAt(index);
  const motion = !reduced && running;

  return (
    <div
      ref={root}
      className={cx("zp-ticket3d", s.root, className)}
      data-scene={scene}
      data-paused={!running || undefined}
      role="img"
      aria-label={t("label")}
    >
      <div className={cx("zp-ticket3d__tilt", s.tilt)} aria-hidden>
        <div className={cx("zp-ticket3d__back", s.back)} />
        <div className={cx("zp-ticket3d__card", s.card)}>
          {/* a light sweep on every change; the key restarts it */}
          <span key={index} className={s.sheen} />
          <div className={s.stack}>
            {HERO_SCENES.map((k) => {
              const on = k === scene;
              return (
                <div key={k} className={cx(s.layer, s.face)} data-on={on || undefined}>
                  <div className="zp-ticket3d__kind">
                    <span>{t(`${k}.kind`)}</span>
                    <LogoMark className="h-6 w-6" />
                  </div>
                  <p className={cx("zp-ticket3d__title mt-3", s.line, s.title)}>
                    <Scramble text={t(`${k}.title`)} on={on} motion={motion} />
                  </p>
                  {k === "membership" ? (
                    <p className={cx("zp-ticket3d__meta", s.stack)}>
                      <span className={cx(s.line, s.before)}>{t("membership.meta")}</span>
                      <span className={cx(s.line, s.after, s.extend)}>{t("membership.metaAfter")}</span>
                    </p>
                  ) : (
                    <p className={cx("zp-ticket3d__meta", s.line)}>
                      <Scramble text={t(`${k}.meta`)} on={on} motion={motion} />
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="zp-ticket3d__perf" />
          <div className="zp-ticket3d__stub">
            <div>
              <span className="zp-ticket3d__yours"><i />{t("yours")}</span>
              <span className={cx("zp-ticket3d__no", s.no)}>{NUMBER.slice(0, 3).join(" ")} <b>{NUMBER[3]}</b></span>
              <span className={s.name}>
                {t("name")} <span className={s.redacted}>████████</span>
              </span>
              <span className={s.stack}>
                {HERO_SCENES.map((k) => (
                  <span key={k} className={cx(s.layer, s.stack)} data-on={k === scene || undefined}>
                    <span className={cx(s.status, s.before)}>{t(`${k}.status`)}</span>
                    <span className={cx(s.status, s.done, s.after)}>{t(`${k}.done`)}</span>
                  </span>
                ))}
              </span>
            </div>
            <Slot scene={scene} live={t("donation.live")} />
          </div>
        </div>
        <div className={s.bubble}>
          <b>{t("donation.amount")}</b>
          <span>{t("donation.message")}</span>
        </div>
        <div className={s.coin}>
          <div className={s.coinSpin}>
            <Coin tone="paper" className={s.coinPaper} />
            <Coin tone="gold" className={s.coinGold} />
          </div>
        </div>
        <Shield className={s.shield} />
      </div>
    </div>
  );
}
