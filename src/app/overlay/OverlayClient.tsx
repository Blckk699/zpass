"use client";
// The alert overlay: polls /api/streams/overlay every few seconds, queues new donations and shows them one at a time
// (pop in, hold, fade out). Hash options: t=<token> (required), test=1 (one sample alert on load), sound=0 (no chime),
// hold=<seconds> (4..30, default 8).
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { zatToZec } from "@/lib/protocol";

const POLL_MS = 3000;
const OUT_MS = 600;

interface Alert {
  key: string;
  amountZat: number;
  message: string | null;
}

// The options live in the URL fragment (never sent to the server). Read it as an external store so the server
// render and hydration see "unknown" (null) and the client re-renders once with the real hash.
function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function chime() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.2, now + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(now + i * 0.12);
      o.stop(now + i * 0.12 + 0.55);
    });
    setTimeout(() => ctx.close().catch(() => undefined), 1200);
  } catch {
    /* audio unavailable: alerts still show */
  }
}

export function OverlayClient() {
  const t = useTranslations("stream");
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => null);
  const params = useMemo(() => (hash === null ? null : new URLSearchParams(hash.replace(/^#/, ""))), [hash]);
  const token = params?.get("t") ?? "";
  const tokenOk = /^[0-9a-f]{64}$/.test(token);
  const sound = params?.get("sound") !== "0";
  const holdParam = Number(params?.get("hold"));
  const holdMs = holdParam >= 4 && holdParam <= 30 ? holdParam * 1000 : 8000;

  // Pending alerts; the one on screen is queue[0]. The test=1 sample alert goes first, once.
  const [queue, setQueue] = useState<Alert[]>([]);
  const [testDone, setTestDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [fetchError, setFetchError] = useState<"unknown" | null>(null);
  const seen = useRef(new Set<string>());
  const testMessage = t("overlay.testMessage");
  const testAlert = useMemo<Alert | null>(
    () => (params?.get("test") === "1" && !testDone ? { key: "test", amountZat: 1_250_000, message: testMessage } : null),
    [params, testDone, testMessage],
  );
  const current = testAlert ?? queue[0] ?? null;
  const error = params === null ? null : !tokenOk ? "no_token" : fetchError;

  // Poll the feed. The first call only fetches the cursor, so old donations are not replayed.
  useEffect(() => {
    if (!tokenOk) return;
    let alive = true;
    let cursor: string | null = null;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const res = await fetch(`/api/streams/overlay${cursor ? `?after=${encodeURIComponent(cursor)}` : ""}`, {
          headers: { "x-overlay-token": token },
          cache: "no-store",
        });
        if (res.status === 404) {
          if (alive) setFetchError("unknown");
          return; // stop polling: the link is wrong or was rotated
        }
        if (res.ok) {
          const data = (await res.json()) as { cursor: string; alerts: Alert[] };
          cursor = data.cursor;
          const fresh = data.alerts.filter((a) => !seen.current.has(a.key));
          fresh.forEach((a) => seen.current.add(a.key));
          if (alive && fresh.length) setQueue((q) => [...q, ...fresh]);
          if (alive) setFetchError(null);
        }
      } catch {
        /* network blip: try again */
      }
      if (alive) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [token, tokenOk]);

  // Show the queue one alert at a time: chime, hold, fade out, then drop it so the next one comes up.
  useEffect(() => {
    if (!current) return;
    if (sound) chime();
    const hold = holdMs + Math.min(6000, (current.message?.length ?? 0) * 40);
    const a = setTimeout(() => setLeaving(true), hold);
    const b = setTimeout(() => {
      if (current.key === "test") setTestDone(true);
      else setQueue((q) => q.slice(1));
      setLeaving(false);
    }, hold + OUT_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [current, holdMs, sound]);

  return (
    <div data-zp-overlay className="zpo">
      <style>{CSS}</style>
      {error && <p className="zpo-err">{error === "no_token" ? t("overlay.noToken") : t("overlay.unknown")}</p>}
      {current && (
        <div key={current.key} className={`zpo-card ${leaving ? "is-out" : "is-in"}`} role="status" aria-live="polite">
          <p className="zpo-kicker">{t("overlay.kicker")}</p>
          <p className="zpo-amount">
            +{zatToZec(current.amountZat)} <span>ZEC</span>
          </p>
          {current.message && <p className="zpo-msg">{current.message}</p>}
        </div>
      )}
    </div>
  );
}

// Scoped to the overlay: hides the site chrome and the page background so OBS composites only the alert.
const CSS = `
html:has([data-zp-overlay]), html:has([data-zp-overlay]) body { background: transparent !important; }
body:has([data-zp-overlay]) header, body:has([data-zp-overlay]) footer { display: none !important; }
.zpo { position: fixed; inset: 0; display: flex; align-items: flex-start; justify-content: center; padding: 48px 24px; pointer-events: none; z-index: 50; }
.zpo-err { pointer-events: auto; font: 600 18px/1.3 var(--zp-sans, system-ui); color: #fff; background: #b3261e; padding: 10px 16px; border-radius: 10px; }
.zpo-card { max-width: 900px; min-width: 420px; text-align: center; padding: 28px 40px 32px; border-radius: 28px;
  background: linear-gradient(160deg, rgba(20,18,12,.92), rgba(38,32,14,.92)); color: #fff;
  box-shadow: 0 0 0 3px #f4b728, 0 24px 80px rgba(0,0,0,.45); font-family: var(--zp-sans, system-ui); }
.zpo-kicker { margin: 0; font-size: 22px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #f4b728; }
.zpo-amount { margin: 6px 0 0; font: 600 76px/1.05 var(--zp-mono, ui-monospace, monospace); letter-spacing: -.02em; text-shadow: 0 2px 0 rgba(0,0,0,.3); }
.zpo-amount span { font-size: 40px; color: #f4b728; }
.zpo-msg { margin: 16px 0 0; font-size: 32px; line-height: 1.3; font-weight: 500; overflow-wrap: anywhere; }
.zpo-card.is-in { animation: zpo-in .7s cubic-bezier(.2,1.4,.4,1) both; }
.zpo-card.is-in .zpo-amount { animation: zpo-pulse 1.2s ease-in-out .7s 2; }
.zpo-card.is-out { animation: zpo-out ${OUT_MS}ms ease-in both; }
@keyframes zpo-in { from { opacity: 0; transform: translateY(-40px) scale(.7); } to { opacity: 1; transform: none; } }
@keyframes zpo-out { to { opacity: 0; transform: translateY(-24px) scale(.96); } }
@keyframes zpo-pulse { 50% { transform: scale(1.06); } }
@media (prefers-reduced-motion: reduce) { .zpo-card.is-in, .zpo-card.is-out, .zpo-card.is-in .zpo-amount { animation-duration: 1ms; } }
`;
