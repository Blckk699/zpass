"use client";
// Landing hero headline. Line 1: "Pay for" plus a typewriter word (tickets, donations, courses, memberships);
// line 2: the core "with no name, no sign-up". Screen readers get one stable sentence.
// The word order matches the hero art scenes (src/components/hero/scenes.ts); `onIndexChange` reports which
// word is being typed so the art can follow.
import { useEffect, useRef, useState } from "react";
import { Onest } from "next/font/google";
import s from "./HeroHeadline.module.css";

const heroFont = Onest({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["700", "800"], display: "swap" });

const HOLD_MS = 2200;
const DELETE_MS = 40;
const TYPE_MS = 75;

/** Types words[i], holds, deletes it, types the next one. Static under reduced motion; pauses in hidden tabs. */
export function useTypewriter(words: string[], onIndexChange?: (i: number) => void) {
  const [state, setState] = useState({ i: 0, text: words[0] ?? "" });
  const cb = useRef(onIndexChange);
  useEffect(() => {
    cb.current = onIndexChange;
  }, [onIndexChange]);

  useEffect(() => {
    if (words.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    let text = words[0];
    let phase: "hold" | "delete" | "type" = "hold";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;

    const step = () => {
      if (!alive) return;
      if (document.hidden) {
        timer = setTimeout(step, 500);
        return;
      }
      if (phase === "hold") {
        phase = "delete";
        timer = setTimeout(step, DELETE_MS);
        return;
      }
      if (phase === "delete") {
        if (text.length > 0) {
          text = text.slice(0, -1);
          setState({ i, text });
          timer = setTimeout(step, DELETE_MS);
          return;
        }
        i = (i + 1) % words.length;
        cb.current?.(i);
        phase = "type";
      }
      const target = words[i];
      if (text.length < target.length) {
        text = target.slice(0, text.length + 1);
        setState({ i, text });
        timer = setTimeout(step, TYPE_MS);
        return;
      }
      phase = "hold";
      timer = setTimeout(step, HOLD_MS);
    };

    timer = setTimeout(step, HOLD_MS);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [words]);

  return state;
}

export function HeroHeadline({
  id,
  words,
  before,
  after,
  tail,
  label,
  onIndexChange,
}: {
  id?: string;
  words: string[];
  before?: string;
  after?: string;
  tail: string;
  label: string;
  onIndexChange?: (i: number) => void;
}) {
  const { text } = useTypewriter(words, onIndexChange);
  return (
    <h1 id={id} aria-label={label} className={s.h1} style={{ fontFamily: heroFont.style.fontFamily }}>
      <span aria-hidden className={s.line}>
        {before ? `${before} ` : null}
        <span className={s.typed}>
          <span className={s.word}>{text || "\u200b"}</span>
          <span className={s.caret} />
        </span>
        {after ? ` ${after}` : null}
      </span>
      <span aria-hidden className={s.tail}>{tail}</span>
    </h1>
  );
}
