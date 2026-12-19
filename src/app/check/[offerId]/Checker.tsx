"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";

const POLL_MS = 1000;
const ROTATE_MS = 45_000;
const RESULT_MS = 3200;
const STATS_MS = 15_000;

type Stats = { title: string; startsAt: number | null; capacity: number | null; sold: number; admitted: number };
type Phase = "init" | "noToken" | "forbidden" | "notFound" | "running";
type Result = { key: number; kind: "ok"; fp: string } | { key: number; kind: "rejected"; reason: string };
type Current = { id: string; born: number; svg: string };
type Conn = "ok" | "offline" | "rateLimited";

const REASONS = ["not_paid", "already_used", "bad_signature", "wrong_event", "expired", "unknown_order"];

function readToken(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const t = params.get("t");
  return t && /^[0-9a-f]{16,128}$/i.test(t) ? t : null;
}

export function Checker({ offerId }: { offerId: string }) {
  const t = useTranslations("event");
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>("init");
  const [stats, setStats] = useState<Stats | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [conn, setConn] = useState<Conn>("ok");

  const token = useRef<string | null>(null);
  // Every challenge still answerable (current + the previous one until it expires): a guest who scanned
  // just before a rotation must still get a result on this screen.
  const watched = useRef(new Map<string, number>());
  const currentRef = useRef<Current | null>(null);
  const creating = useRef(false);
  const polling = useRef(false);
  const resultTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultKey = useRef(0);
  const retryAt = useRef(0); // failed challenge creation: retried by the poll loop

  const loadStats = useCallback(async (): Promise<number | null> => {
    try {
      const res = await fetch(`/check/${offerId}/stats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkerToken: token.current }),
        cache: "no-store",
      });
      if (res.status === 403) return 403;
      if (res.status === 404) return 404;
      if (!res.ok) return null;
      setStats((await res.json()) as Stats);
      return 200;
    } catch {
      return null;
    }
  }, [offerId]);

  const newChallenge = useCallback(async () => {
    if (creating.current) return;
    creating.current = true;
    try {
      const res = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId, purpose: "checkin", checkerToken: token.current }),
      });
      if (res.status === 403) return setPhase("forbidden");
      if (res.status === 404) return setPhase("notFound");
      if (res.status === 429) {
        setConn("rateLimited");
        retryAt.current = Date.now() + 10_000;
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const { id, expiresAt } = (await res.json()) as { id: string; expiresAt: number };
      const svg = await QRCode.toString(`${window.location.origin}/c/${id}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
      // Server clock vs. ours may differ: keep the TTL, not the absolute time.
      watched.current.set(id, Date.now() + Math.max(5_000, expiresAt - Date.now()));
      const next = { id, born: Date.now(), svg };
      currentRef.current = next;
      setCurrent(next);
      setConn("ok");
    } catch {
      setConn("offline");
      retryAt.current = Date.now() + 2_000;
    } finally {
      creating.current = false;
    }
  }, [offerId]);

  const showResult = useCallback(
    (r: { kind: "ok"; fp: string } | { kind: "rejected"; reason: string }) => {
      if (resultTimer.current) clearTimeout(resultTimer.current);
      setResult({ ...r, key: ++resultKey.current });
      try {
        navigator.vibrate?.(r.kind === "ok" ? 120 : [80, 60, 80]);
      } catch {
        /* not supported */
      }
      resultTimer.current = setTimeout(() => setResult(null), RESULT_MS);
      if (r.kind === "ok") {
        setStats((s) => (s ? { ...s, admitted: s.admitted + 1 } : s));
        void loadStats();
      }
    },
    [loadStats],
  );

  // Boot: token from the fragment → stats (also validates the token) → first challenge.
  useEffect(() => {
    token.current = readToken();
    void (async () => {
      if (!token.current) return setPhase("noToken");
      const s = await loadStats();
      if (s === 403) return setPhase("forbidden");
      if (s === 404) return setPhase("notFound");
      setPhase("running");
      void newChallenge();
    })();
    // A different key pasted into the same tab: start over with it.
    const onHash = () => window.location.reload();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [loadStats, newChallenge]);

  // Poll all watched challenges once a second; rotate the code every 45 s.
  useEffect(() => {
    if (phase !== "running") return;
    const tick = async () => {
      const cur = currentRef.current;
      if (retryAt.current && Date.now() >= retryAt.current) {
        retryAt.current = 0;
        void newChallenge();
      } else if (!retryAt.current && cur && Date.now() - cur.born > ROTATE_MS) void newChallenge();
      if (polling.current || watched.current.size === 0) return;
      polling.current = true;
      try {
        await Promise.all(
          [...watched.current.entries()].map(async ([id, until]) => {
            if (Date.now() > until + 3_000) {
              watched.current.delete(id);
              if (currentRef.current?.id === id) void newChallenge();
              return;
            }
            const res = await fetch(`/api/challenges/${id}`, { cache: "no-store" });
            if (!res.ok) return;
            const v = (await res.json()) as { status: string; rejectReason?: string; fingerprint?: string };
            if (v.status === "open") return;
            watched.current.delete(id);
            const wasCurrent = currentRef.current?.id === id;
            if (v.status === "ok") showResult({ kind: "ok", fp: v.fingerprint ?? "" });
            else if (v.status === "rejected") showResult({ kind: "rejected", reason: v.rejectReason ?? "" });
            // A used code is gone: show a fresh one right away (it waits behind the result screen).
            if (wasCurrent) void newChallenge();
          }),
        );
        setConn((c) => (c === "offline" ? "ok" : c));
      } catch {
        setConn("offline");
      } finally {
        polling.current = false;
      }
    };
    const iv = setInterval(() => void tick(), POLL_MS);
    const sv = setInterval(() => void loadStats(), STATS_MS);
    return () => {
      clearInterval(iv);
      clearInterval(sv);
    };
  }, [phase, newChallenge, showResult, loadStats]);

  // Keep the screen on while the door is open.
  useEffect(() => {
    if (phase !== "running" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        if (document.visibilityState === "visible" && !cancelled) lock = await navigator.wakeLock.request("screen");
      } catch {
        /* denied (battery saver, iframe): ignore */
      }
    };
    const onVis = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    void acquire();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release().catch(() => {});
    };
  }, [phase]);

  useEffect(() => () => {
    if (resultTimer.current) clearTimeout(resultTimer.current);
  }, []);

  const dismiss = () => {
    if (resultTimer.current) clearTimeout(resultTimer.current);
    setResult(null);
  };

  if (phase !== "running") return <Gate phase={phase} />;

  const dateTag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  const when = stats?.startsAt
    ? new Intl.DateTimeFormat(dateTag, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(stats.startsAt))
    : null;

  return (
    <div className="fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-stone-950 text-white select-none">
      <style>{`
        @keyframes zp-rotate { from { transform: scaleX(1) } to { transform: scaleX(0) } }
        @keyframes zp-pop { 0% { opacity: 0; transform: scale(.92) } 60% { opacity: 1; transform: scale(1.02) } 100% { transform: scale(1) } }
        @keyframes zp-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes zp-shake { 0%,100% { transform: translateX(0) } 20%,60% { transform: translateX(-10px) } 40%,80% { transform: translateX(10px) } }
        @media (prefers-reduced-motion: reduce) { .zp-anim { animation: none !important } }
      `}</style>

      <header className="flex items-start justify-between gap-4 px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[.18em] text-amber-400">{t("checker.door")}</p>
          <h1 className="mt-1 truncate text-lg font-semibold sm:text-2xl">{stats?.title ?? "…"}</h1>
          {when && <p className="text-sm text-stone-400">{when}</p>}
        </div>
        <div className="shrink-0 text-right" aria-live="polite">
          <p className="text-xs uppercase tracking-[.18em] text-stone-400">{t("checker.admitted")}</p>
          <p className="mt-0.5 font-semibold tabular-nums">
            <span className="text-3xl sm:text-4xl">{stats?.admitted ?? 0}</span>
            {stats?.capacity != null && <span className="text-lg text-stone-400 sm:text-xl"> / {stats.capacity}</span>}
          </p>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-5 py-4 landscape:flex-row landscape:gap-10">
        <div className="relative rounded-[1.75rem] bg-white p-[clamp(14px,3.5vmin,28px)] shadow-[0_0_0_1px_rgba(255,255,255,.08),0_30px_80px_-20px_rgba(244,183,40,.35)]">
          <div
            className="aspect-square w-[min(78vw,58dvh,560px)] landscape:w-[min(46vw,66dvh,560px)] [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={t("checker.qrLabel")}
            dangerouslySetInnerHTML={current ? { __html: current.svg } : undefined}
          />
          {!current && (
            <div className="absolute inset-0 flex items-center justify-center text-stone-500">
              <span className="size-10 animate-spin rounded-full border-4 border-stone-300 border-t-amber-500" />
            </div>
          )}
        </div>
        <div className="max-w-sm text-center landscape:text-left">
          <p className="text-2xl font-semibold text-balance sm:text-3xl">{t("checker.scan")}</p>
          <p className="mt-2 text-stone-400 text-pretty">{t("checker.scanHint")}</p>
          {conn !== "ok" && (
            <p role="status" className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-sm text-amber-300">
              <span className="size-2 animate-pulse rounded-full bg-amber-400" />
              {t(conn === "offline" ? "checker.offline" : "checker.rateLimited")}
            </p>
          )}
        </div>
      </main>

      <footer className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-6">
        <div className="h-1 overflow-hidden rounded-full bg-white/10">
          {current && (
            <div
              key={current.id}
              className="zp-anim h-full origin-left rounded-full bg-amber-400/80"
              style={{ animation: `zp-rotate ${ROTATE_MS}ms linear forwards` }}
            />
          )}
        </div>
        <div className="mt-2 flex items-center justify-between gap-4 text-xs text-stone-500">
          <span>{t("checker.rotates")}</span>
          <span className="hidden sm:inline">{t("checker.private")}</span>
        </div>
      </footer>

      {result && (
        <button
          key={result.key}
          type="button"
          onClick={dismiss}
          aria-live="assertive"
          className={`zp-anim fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 px-6 text-center ${
            result.kind === "ok" ? "bg-emerald-600" : "bg-red-600"
          }`}
          style={{ animation: "zp-fade 120ms ease-out" }}
        >
          <span
            className="zp-anim flex size-[min(38vw,30dvh,220px)] items-center justify-center rounded-full bg-white/20"
            style={{ animation: result.kind === "ok" ? "zp-pop 380ms cubic-bezier(.2,.9,.3,1.2)" : "zp-shake 420ms ease-in-out" }}
          >
            {result.kind === "ok" ? (
              <svg aria-hidden viewBox="0 0 24 24" className="size-3/5"><path d="M4.5 12.5l5 5L19.5 7" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            ) : (
              <svg aria-hidden viewBox="0 0 24 24" className="size-3/5"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" /></svg>
            )}
          </span>
          <span className="text-[clamp(2.5rem,9vmin,5.5rem)] font-bold leading-none tracking-tight">
            {result.kind === "ok" ? t("checker.ok") : t("checker.rejected")}
          </span>
          {result.kind === "ok" ? (
            <span className="font-mono text-[clamp(1.1rem,3.6vmin,2rem)] text-white/90">{t("checker.passNo", { fp: result.fp })}</span>
          ) : (
            <span className="max-w-xl text-[clamp(1.2rem,4vmin,2.2rem)] font-medium text-white/95 text-balance">
              {t(`checker.reason.${REASONS.includes(result.reason) ? result.reason : "other"}`)}
            </span>
          )}
          {result.kind === "ok" && stats && (
            <span className="text-lg text-white/80 tabular-nums">
              {t("checker.admitted")}: {stats.admitted}
              {stats.capacity != null && ` / ${stats.capacity}`}
            </span>
          )}
          <span className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] text-sm text-white/70">{t("checker.tapNext")}</span>
        </button>
      )}
    </div>
  );
}

function Gate({ phase }: { phase: Exclude<Phase, "running"> }) {
  const t = useTranslations("event");
  if (phase === "init")
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950">
        <span className="size-10 animate-spin rounded-full border-4 border-stone-700 border-t-amber-400" aria-label={t("checker.loading")} />
      </div>
    );
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-stone-950 px-6 text-center text-white">
      <span className="flex size-20 items-center justify-center rounded-full bg-red-500/15 text-red-400">
        <svg aria-hidden viewBox="0 0 24 24" className="size-10"><path d="M12 8v5M12 16.5v.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      </span>
      <h1 className="text-3xl font-semibold">{t(`checker.gate.${phase}.title`)}</h1>
      <p className="max-w-md text-stone-300 text-pretty">{t(`checker.gate.${phase}.body`)}</p>
    </div>
  );
}
