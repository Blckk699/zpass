"use client";
// The hero's moving parts in one client island: the typewriter headline owns the clock and tells the art which
// scene to show, so the word and the pass always change together. Pills (`top`) and the lead and buttons
// (`children`) stay server-rendered and are passed in.
import { useState, type ReactNode } from "react";
import { HeroArt } from "./HeroArt";
import { HeroHeadline } from "./HeroHeadline";

export function Hero({
  headline,
  top,
  children,
}: {
  headline: Omit<Parameters<typeof HeroHeadline>[0], "onIndexChange">;
  top?: ReactNode;
  children?: ReactNode;
}) {
  const [active, setActive] = useState(0);
  return (
    <div className="zp-hero__in">
      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
        {top}
        <HeroHeadline {...headline} onIndexChange={setActive} />
        {children}
      </div>
      <HeroArt active={active} />
    </div>
  );
}
