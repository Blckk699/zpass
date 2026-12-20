"use client";
// The landing hero art: one tilted pass that morphs through what a ZPass can be (ticket, donation, course,
// membership), in step with the rotating headline. The pass number stays, the name stays hidden, and each new
// title "decrypts" like a shielded memo. CSS does the motion; this file only picks the scene and the clock.
//
// Contract: `active` indexes HERO_SCENES. The headline owns the timer and passes it; without it, HeroArt runs its
// own clock (HERO_SCENE_MS) so it can be previewed alone. Reduced motion pins the ticket scene and stops cycling.
// Off-screen or in a hidden tab, the clock and every CSS animation pause.
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Coin, LogoMark, Shield, qrPath } from "@/components/art";
import { cx } from "@/components/ui/cx";
import { HERO_SCENES, HERO_SCENE_MS, sceneAt, scrambleFrame, type HeroScene } from "./scenes";
import s from "./HeroArt.module.css";

const NUMBER = ["3766", "1418", "5395", "cd8c"] as const;
// Split-bill shares are shown as short pass ids, never names. The last one pays on the beat.
const SHARES = ["7c2e", "a91f", "03bd", "cd8c"] as const;
// Short on purpose: the title is readable within a third of a second, so a glance never lands on hex noise.
const SCRAMBLE_MS = 340;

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
      const p = Math.min(1, (now - t0) / SCRAMBLE_MS);
      // ease-out: most characters settle in the first half, and the noise changes only six times in all
      node.nodeValue = scrambleFrame(text, 1 - (1 - p) * (1 - p), seed + Math.floor(p * 6));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // rAF can be throttled (battery saver, a busy main thread); a timer guarantees the clean text lands on time
    const done = window.setTimeout(() => {
      cancelAnimationFrame(raf);
      node.nodeValue = text;
    }, SCRAMBLE_MS + 40);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(done);
      node.nodeValue = text;
    };
  }, [on, text, motion]);
  return <span ref={ref}>{text}</span>;
}

function PseudoQr() {
  return (
    <svg viewBox="0 0 21 21" className={s.qr} shapeRendering="crispEdges" focusable="false">
      <path d={qrPath()} fill="currentColor" fillRule="evenodd" />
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

/** A small coin seen from the side, for the fundraiser pile. */
function MiniCoin({ y, lit }: { y: number; lit?: boolean }) {
  return (
    <g>
      <path d={`M14 ${y}v5c0 4.4 8 8 18 8s18-3.6 18-8v-5z`} fill="#9C6A00" />
      <ellipse cx="32" cy={y} rx="18" ry="8" fill={lit ? "#FFE89A" : "#F4B728"} />
      <ellipse cx="32" cy={y} rx="13" ry="5.2" fill="none" stroke="#9C6A00" strokeWidth="1.2" opacity="0.55" />
      <path d={`M17 ${y - 2}c3-3.4 8-5 14-5`} fill="none" stroke="#FFF6D2" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
    </g>
  );
}

function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} focusable="false">
      <path d="M20 2c1.5 10 6 16 18 18-12 2-16.5 8-18 18-1.5-10-6-16-18-18 12-2 16.5-8 18-18z" fill="currentColor" />
    </svg>
  );
}

/** The square on the stub that changes per scene: QR, live stream, padlock, renewal ring. */
function Slot({ scene, live, amount }: { scene: HeroScene; live: string; amount: string }) {
  const id = useId();
  return (
    <div className={s.slot}>
      <div className={cx(s.layer, s.slotTicket)} data-on={scene === "ticket" || undefined}>
        <PseudoQr />
        <span className={s.scan} />
        <span className={s.checkin}><Check /></span>
      </div>
      <div className={cx(s.layer, s.slotLive)} data-on={scene === "donation" || undefined}>
        <span className={s.liveTag}><i />{live}</span>
        <svg viewBox="0 0 64 64" className={s.liveFace} focusable="false">
          <circle cx="46" cy="27" r="7" fill="currentColor" />
          <path d="M32 50a14 14 0 0128 0v14H32z" fill="currentColor" />
        </svg>
        <span className={s.eq}><i /><i /><i /><i /><i /></span>
      </div>
      <div className={cx(s.layer, s.slotLock)} data-on={scene === "course" || undefined}>
        <svg viewBox="0 0 64 64" focusable="false">
          <defs>
            <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFE89A" />
              <stop offset="0.55" stopColor="#F4B728" />
              <stop offset="1" stopColor="#D2900A" />
            </linearGradient>
            <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#D8D2C2" />
              <stop offset="0.35" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#8F8873" />
            </linearGradient>
          </defs>
          <g className={s.shackle}>
            <path d="M21 31V21a11 11 0 0122 0v10" fill="none" stroke={`url(#${id}m)`} strokeWidth="6" strokeLinecap="round" />
            <path d="M19.3 27v-6a12.7 12.7 0 0112.7-12.7" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          </g>
          <rect x="14.5" y="31.5" width="38" height="27" rx="8" fill="#7A5000" />
          <rect x="13" y="29" width="38" height="27" rx="8" fill={`url(#${id}b)`} />
          <rect x="13.6" y="29.6" width="36.8" height="25.8" rx="7.4" fill="none" stroke="#FFF6D2" strokeWidth="1.2" opacity="0.7" />
          <rect x="13" y="29" width="38" height="6" rx="3" fill="#fff" opacity="0.2" />
          <circle cx="32" cy="42.5" r="8.5" fill="#E0A010" opacity="0.6" />
          <circle cx="32" cy="40.5" r="3.6" fill="#17150F" />
          <path d="M30.5 42.5h3l1.2 6.5h-5.4z" fill="#17150F" />
        </svg>
      </div>
      <div className={cx(s.layer, s.slotRing)} data-on={scene === "membership" || undefined}>
        <svg viewBox="0 0 64 64" focusable="false">
          <circle cx="32" cy="32" r="29.5" fill="none" stroke="rgba(248,245,236,0.22)" strokeWidth="1.5" strokeDasharray="1.5 4.68" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(248,245,236,0.12)" strokeWidth="7" />
          <circle className={s.ringArc} cx="32" cy="32" r="22" fill="none" strokeWidth="7" strokeLinecap="round" pathLength="100" transform="rotate(-90 32 32)" />
        </svg>
        <Check className={s.ringTick} />
      </div>
      <div className={cx(s.layer, s.slotFund)} data-on={scene === "fundraiser" || undefined}>
        <svg viewBox="0 0 64 64" focusable="false">
          {[52, 45, 38].map((y) => <MiniCoin key={y} y={y} />)}
          <g className={s.fundDrop}><MiniCoin y={31} lit /></g>
        </svg>
        <span className={s.fundAmount}>{amount}</span>
      </div>
      <div className={cx(s.layer, s.slotSplit)} data-on={scene === "split" || undefined}>
        <svg viewBox="0 0 64 64" focusable="false">
          <g className={s.plane}>
            <path d="M52 12L10 28l13 5z" fill="#fff" />
            <path d="M52 12L23 33l4 13z" fill="#CFEBFF" />
            <path d="M52 12L27 46l6-9z" fill="#8CC8F2" />
            <path d="M52 12L33 37l11 5z" fill="#fff" />
          </g>
        </svg>
        <span className={s.splitDots}><i /><i /><i /><i /></span>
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
        <div className={s.back2} />
        <div className={cx("zp-ticket3d__card", s.card)}>
          {/* a light sweep on every change; the key restarts it */}
          <span key={index} className={s.sheen} />
          <div className={s.stack}>
            {HERO_SCENES.map((k) => {
              const on = k === scene;
              return (
                <div key={k} className={cx(s.layer, s.face)} data-on={on || undefined}>
                  <div className={cx("zp-ticket3d__kind", s.kind)}>
                    <LogoMark className="h-6 w-6" />
                    <span>{t(`${k}.kind`)}</span>
                  </div>
                  <p className={cx("zp-ticket3d__title mt-3", s.line, s.title)}>
                    <Scramble text={t(`${k}.title`)} on={on} motion={motion} />
                  </p>
                  {k === "membership" ? (
                    <p className={cx("zp-ticket3d__meta", s.stack)}>
                      <span className={cx(s.line, s.before)}>{t("membership.meta")}</span>
                      <span className={cx(s.line, s.after, s.extend)}>{t("membership.metaAfter")}</span>
                    </p>
                  ) : k === "fundraiser" ? (
                    <p className={cx("zp-ticket3d__meta", s.fund)}>
                      <span className={s.fundBar}><i /></span>
                      <span className={cx(s.stack, s.fundSum)}>
                        <span className={s.before}>{t("fundraiser.raised")}</span>
                        <span className={cx(s.after, s.extend)}>{t("fundraiser.raisedAfter")}</span>
                      </span>
                    </p>
                  ) : k === "split" ? (
                    <p className={cx("zp-ticket3d__meta", s.shares)}>
                      {SHARES.map((id) => (
                        <span key={id} className={s.share}><i><Check /></i>{id}</span>
                      ))}
                    </p>
                  ) : (
                    <p className={cx("zp-ticket3d__meta", s.line)}>{t(`${k}.meta`)}</p>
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
            <Slot scene={scene} live={t("donation.live")} amount={t("fundraiser.amount")} />
          </div>
        </div>
        <div className={s.bubble}>
          <Coin className={s.bubbleCoin} />
          <div>
            <b>{t("donation.amount")}</b>
            <span>{t("donation.message")}</span>
          </div>
        </div>
        <div className={s.coin}>
          <div className={s.coinSpin}>
            <Coin tone="paper" className={s.coinPaper} />
            <Coin tone="gold" className={s.coinGold} />
          </div>
        </div>
        <Shield className={s.shield} />
        <Spark className={cx(s.spark, s.sparkA)} />
        <Spark className={cx(s.spark, s.sparkB)} />
      </div>
    </div>
  );
}
