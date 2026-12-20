"use client";
// Landing hero headline: line 1 rotates through what you can sell (tickets, donations, courses, memberships),
// line 2 keeps the core ("with no name, no sign-up"). Screen readers get one stable sentence.
// The word order matches the hero art scenes (src/components/hero/scenes.ts), so both can share `active`.
import { useEffect, useState } from "react";
import s from "./HeroHeadline.module.css";

export const HERO_INTERVAL_MS = 3200;

/** Cycles 0..count-1 every HERO_INTERVAL_MS; stops under reduced motion and while the tab is hidden. */
export function useHeroCycle(count: number): number {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (count < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (timer || document.hidden) return;
      timer = setInterval(() => setI((n) => (n + 1) % count), HERO_INTERVAL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = undefined;
    };
    const onVis = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [count]);
  return i;
}

export function HeroHeadline({
  id,
  words,
  tail,
  label,
  active,
}: {
  id?: string;
  words: string[];
  tail: string;
  label: string;
  /** Controlled index (when the art drives the timer); otherwise the headline cycles on its own. */
  active?: number;
}) {
  const own = useHeroCycle(active === undefined ? words.length : 0);
  const i = (active ?? own) % words.length;
  return (
    <h1 id={id} aria-label={label} className={s.h1}>
      <span aria-hidden className={s.line}>
        <span key={i} className={s.word}>{words[i]}</span>
      </span>
      <span aria-hidden className={s.tail}>{tail}</span>
    </h1>
  );
}
