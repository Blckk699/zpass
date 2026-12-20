"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SignalVignette } from "@/components/art/pages";
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";
import { Countdown } from "@/components/ui/Countdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { PassNumber } from "@/components/ui/PassNumber";
import { Spinner } from "@/components/ui/Spinner";
import { Status } from "@/components/ui/Status";
import { Rows } from "@/components/ui/Table";
import { formatValidUntil } from "@/components/membership/format";

const POLL_MS = 1000;
const ROTATE_MS = 45_000;
const RESULT_MS = 3000;
const STATS_MS = 15_000;

type Stats = {
  title: string;
  startsAt: number | null;
  capacity: number | null;
  sold: number;
  admitted: number;
  /** Memberships (#41): multi-entry door. */
  membership?: { validityDays: number; active: number; expired: number };
};
type Phase = "init" | "noToken" | "forbidden" | "notFound" | "running";
type Verdict = { kind: "ok"; fp: string; validUntil?: number } | { kind: "rejected"; reason: string };
type Result = Verdict & { key: number; at: number };
type Current = { id: string; born: number; svg: string };
type Conn = "ok" | "offline" | "rateLimited";

const REASONS = ["not_paid", "already_used", "bad_signature", "wrong_event", "expired", "unknown_order"];
const MEMBERSHIP_REASONS = ["membership_expired", "cooldown"];
const RECENT = 3;

function reasonKey(reason: string): string {
  return REASONS.includes(reason) ? reason : "other";
}

function readToken(): string | null {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const t = params.get("t");
  return t && /^[0-9a-f]{16,128}$/i.test(t) ? t : null;
}

export function Checker({ offerId }: { offerId: string }) {
  const t = useTranslations("event");
  const tm = useTranslations("membership.checker");
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>("init");
  const [stats, setStats] = useState<Stats | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [recent, setRecent] = useState<Result[]>([]);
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
      const svg = await QRCode.toString(`${window.location.origin}/c/${id}`, {
        type: "svg",
        margin: 0,
        errorCorrectionLevel: "Q",
        color: { dark: "#151514", light: "#ffffff00" }, // --qr-ink on the page / on the white plate in dark
      });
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
    (r: Verdict) => {
      if (resultTimer.current) clearTimeout(resultTimer.current);
      const shown: Result = { ...r, key: ++resultKey.current, at: Date.now() };
      setResult(shown);
      setRecent((list) => [shown, ...list].slice(0, RECENT));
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
            const v = (await res.json()) as { status: string; rejectReason?: string; fingerprint?: string; validUntil?: number };
            if (v.status === "open") return;
            watched.current.delete(id);
            const wasCurrent = currentRef.current?.id === id;
            if (v.status === "ok") showResult({ kind: "ok", fp: v.fingerprint ?? "", validUntil: v.validUntil });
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
    ? new Intl.DateTimeFormat(dateTag, {
        // Browsers ship no Kazakh month names ("M12"): numeric date there.
        ...(locale === "kk" ? { day: "2-digit", month: "2-digit" } : { day: "numeric", month: "short" }),
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(stats.startsAt))
    : null;
  const clock = new Intl.DateTimeFormat(dateTag, { hour: "2-digit", minute: "2-digit", hour12: false });
  const counter = stats
    ? stats.membership
      ? tm("counter", { n: stats.admitted })
      : stats.capacity != null
      ? t("checker.counter", { n: stats.admitted, capacity: stats.capacity })
      : t("checker.counterNoCap", { n: stats.admitted })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex h-dvh flex-col overflow-y-auto bg-bg text-text select-none">
      <style>{`@keyframes zp-flip { from { opacity: 0 } to { opacity: 1 } }`}</style>
      <header className="flex items-baseline justify-between gap-6 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] md:px-12 md:pt-8">
        <div className="min-w-0">
          <p className="text-label text-text-muted">
            {t("checker.door")}
            {stats?.membership && <> · {tm("mode")} · {tm("members", { active: stats.membership.active, expired: stats.membership.expired })}</>}
          </p>
          <h1 className="mt-1 truncate text-title-sm md:text-title-md">
            {stats?.title ?? "…"}
            {when && <span className="font-normal text-text-muted"> · {when}</span>}
          </h1>
        </div>
        {counter && (
          <p className="shrink-0 text-body text-text-muted md:text-body-lg" aria-live="polite">
            {counter}
          </p>
        )}
      </header>

      <main className="flex flex-1 flex-col gap-8 px-6 py-8 md:px-12 landscape:flex-row landscape:items-center landscape:gap-12 lg:gap-16">
        <div className="zp-qrplate zp-qrplate--bare relative shrink-0 self-start landscape:self-center">
          <div
            className="aspect-square w-[min(calc(100vw-3rem),52dvh,420px)] landscape:w-[min(42vw,calc(100dvh-11rem),420px)] [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
            role="img"
            aria-label={t("checker.qrLabel")}
            dangerouslySetInnerHTML={current ? { __html: current.svg } : undefined}
          />
          {!current && (
            <div className="absolute inset-0 flex items-center justify-center text-qr-ink">
              <Spinner label={t("checker.loading")} />
            </div>
          )}
        </div>

        <div className="flex min-w-0 max-w-[32rem] flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="text-display-md lg:text-display-lg">{t("checker.aim")}</p>
            <p className="text-body-lg text-text-muted">{t("checker.aimHint")}</p>
          </div>
          {current && (
            <Countdown
              key={current.id}
              endsAt={current.born + ROTATE_MS}
              total={ROTATE_MS / 1000}
              label={t.raw("checker.newCodeIn") as string}
            />
          )}
          {conn !== "ok" && (
            <p role="status">
              <Status kind="warning">{t(conn === "offline" ? "checker.offline" : "checker.rateLimited")}</Status>
            </p>
          )}
          {recent.length > 0 && (
            <section aria-labelledby="zp-recent" className="hidden flex-col gap-2 landscape:flex">
              <h2 id="zp-recent" className="text-label text-text-muted">{t("checker.lastChecks")}</h2>
              <Rows flush>
                {recent.map((r) => (
                  <li key={r.key} className="flex items-baseline gap-4">
                    <span className="font-mono text-code text-text-muted">{clock.format(r.at)}</span>
                    <span className="min-w-0 flex-1 truncate">{r.kind === "ok" ? <PassNumber value={r.fp} /> : null}</span>
                    {r.kind === "ok" ? (
                      <Status kind="paid">{t("checker.rowIn")}</Status>
                    ) : (
                      <Status kind="danger">
                        {MEMBERSHIP_REASONS.includes(r.reason) ? tm(`short.${r.reason}`) : t(`checker.short.${reasonKey(r.reason)}`)}
                      </Status>
                    )}
                  </li>
                ))}
              </Rows>
            </section>
          )}
        </div>
      </main>

      <footer className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-12 md:pb-8">
        <p className="text-caption text-text-muted">{t("checker.private")}</p>
      </footer>

      {result && (
        // The whole field is the tap target (a checker taps anywhere); the sr-only button is the keyboard path.
        <div
          key={result.key}
          onClick={dismiss}
          className={`zp-signal fixed inset-0 z-[60] h-dvh w-full cursor-pointer portrait:justify-center portrait:gap-10 md:portrait:gap-16 ${result.kind === "ok" ? "" : "zp-signal--deny"} px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] md:p-16`}
          style={{ animation: "zp-flip 160ms ease-out" }}
        >
          {/* Phone: the counter sits on its own line above the art (beside it, it wrapped word by word and ran
              off the edge); md+: art left, counter right. Portrait screens centre the art and the verdict as one
              group instead of pinning them to opposite edges with an empty half-screen between. */}
          <div className="flex flex-col-reverse items-start gap-4 md:flex-row md:justify-between md:gap-6">
            <SignalVignette key={result.key} kind={result.kind === "ok" ? "admit" : "deny"} fp={result.kind === "ok" ? result.fp : undefined} label={result.kind === "ok" ? t("checker.ok") : t("checker.rejected")} />
            {counter && <p className="text-title-md whitespace-nowrap md:text-title-lg">{counter}</p>}
          </div>
          <div role="alert" className="flex flex-col gap-5 md:gap-6">
            <p className="text-[clamp(3.5rem,11vw,7rem)] leading-[0.93] font-semibold tracking-[-0.04em] text-balance">
              {result.kind === "ok" ? t("checker.ok") : t("checker.rejected")}
            </p>
            {result.kind === "rejected" && (
              <p className="text-title-lg md:text-display-md">
                {MEMBERSHIP_REASONS.includes(result.reason) ? tm(`reason.${result.reason}`) : t(`checker.reason.${reasonKey(result.reason)}`)}
              </p>
            )}
            {result.kind === "ok" && result.validUntil != null && (
              <p className="text-title-md md:text-title-lg">{tm("validUntil", { date: formatValidUntil(result.validUntil, locale) })}</p>
            )}
            {result.kind === "ok" && result.fp && <PassNumber value={result.fp} size="signal" className="max-md:text-[24px] max-md:leading-[32px]" />}
            <Countdown
              className="mt-2 max-w-xl"
              endsAt={result.at + RESULT_MS}
              total={Math.round(RESULT_MS / 1000)}
              label={t.raw("checker.nextCode") as string}
            />
          </div>
          <button type="button" onClick={dismiss} className="sr-only">
            {t("checker.dismiss")}
          </button>
        </div>
      )}
    </div>
  );
}

function Gate({ phase }: { phase: Exclude<Phase, "running"> }) {
  const t = useTranslations("event");
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg px-6 py-12 text-text md:px-12">
      {phase === "init" ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner label={t("checker.loading")} />
        </div>
      ) : (
        <EmptyState fill title={t(`checker.gate.${phase}.title`)} body={t(`checker.gate.${phase}.body`)} className="md:flex-none md:justify-start" />
      )}
    </div>
  );
}
