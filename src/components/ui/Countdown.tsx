"use client";
// README "Countdown": a sentence and a 2 px line shrinking right-to-left. Replaces the ring. role=timer, not live.
import { useEffect, useState } from "react";
import { cx } from "./cx";

export function Countdown({
  endsAt,
  total,
  label,
  onDone,
  className,
}: {
  /** Epoch ms when the period ends. */
  endsAt: number;
  /** Length of the whole period in seconds (for the line), e.g. 45. */
  total: number;
  /** Sentence with `{s}` for the seconds left, e.g. t.raw("newCodeIn") → "Новый код через {s} с". */
  label: string;
  onDone?: () => void;
  className?: string;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [endsAt]);
  const left = now == null ? total : Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    if (now != null && left === 0) onDone?.();
  }, [left, now, onDone]);
  const pct = total > 0 ? Math.min(100, (left / total) * 100) : 0;
  return (
    <div className={cx("zp-count", className)} role="timer">
      <p className="t-title-sm">{label.replace("{s}", String(left))}</p>
      <div className="zp-bar" aria-hidden>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
