"use client";
// Frame for the landing's UI-vignette art: a decorative, aria-hidden box whose CSS loops pause while it is
// off-screen or the tab is hidden (data-paused, see globals.css §8 ".zp-ui"). Children render on the server.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function UiArt({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const on = () => setTabVisible(document.visibilityState === "visible");
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return (
    <span ref={ref} className={cx("zp-ui", className)} data-paused={!(onScreen && tabVisible) || undefined} aria-hidden>
      {children}
    </span>
  );
}
