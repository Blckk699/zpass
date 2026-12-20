"use client";
// /c/<challengeId> (README "ChallengeResult", top change #6). The guest's browser signs the door/course challenge
// with the pass stored here. Accepted / denied: the whole screen is signal green / red, content anchored to the
// bottom (thumb zone), mirroring the checker tablet. Not paid, stale code, no pass, network: a plain page with what
// to do, because nothing was denied.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { signChallenge } from "@/lib/crypto";
import { getPassesForOffer, type StoredPass } from "@/lib/pass-store";
import { fingerprint, type ChallengePurpose } from "@/lib/protocol";
import { SignalVignette } from "@/components/art/pages";
import { Button, ButtonLink, Note, PassNumber, Spinner, buttonClass, cx } from "@/components/ui";
import { RestoreForm } from "@/components/pass/RestoreForm";

type Failure =
  | "not_paid"
  | "already_used"
  | "bad_signature"
  | "wrong_event"
  | "expired"
  | "unknown_order"
  | "rate_limited"
  | "network";

type State =
  | { kind: "loading" }
  | { kind: "closed" }
  | { kind: "noPass" }
  | { kind: "choose"; passes: StoredPass[] }
  | { kind: "submitting"; pass: StoredPass }
  | { kind: "success"; pass: StoredPass }
  | { kind: "failed"; reason: Failure; pass?: StoredPass };

const KNOWN: Failure[] = ["not_paid", "already_used", "bad_signature", "wrong_event", "expired", "unknown_order"];
/** Refusals: the pass was checked and is not valid here. Shown in full red. */
const DENIED: Failure[] = ["already_used", "bad_signature", "wrong_event", "unknown_order"];
/** "Подписываем…" stays at least this long so the state reads as a step, not a flash. */
const MIN_SIGNING_MS = 400;
/** Pass number on green/red: groups 1–3 at 72% white, the last group white (README "PassNumber"). */
const ON_SIGNAL = "!text-white/72 [&_b]:!text-signal-ink";

interface Props {
  challengeId: string;
  offerId: string;
  offerSlug: string;
  offerTitle: string;
  purpose: ChallengePurpose;
  open: boolean;
}

export function ChallengeResponder({ challengeId, offerId, offerSlug, offerTitle, purpose, open }: Props) {
  const t = useTranslations("challenge");
  const router = useRouter();
  const [state, setState] = useState<State>(open ? { kind: "loading" } : { kind: "closed" });
  const started = useRef(false);

  const submit = useCallback(
    async (pass: StoredPass) => {
      setState({ kind: "submitting", pass });
      const minWait = new Promise((r) => setTimeout(r, MIN_SIGNING_MS));
      let next: State;
      try {
        const sig = await signChallenge(pass.secretHex, purpose, challengeId, offerId);
        const res = await fetch(`/api/challenges/${challengeId}/respond`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: pass.orderId, pubkey: pass.pubkeyHex, sig }),
        });
        if (res.status === 429) {
          next = { kind: "failed", reason: "rate_limited", pass };
        } else {
          const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
          if (data?.ok) next = { kind: "success", pass };
          else {
            const reason = KNOWN.includes(data?.reason as Failure) ? (data!.reason as Failure) : "network";
            next = { kind: "failed", reason, pass };
          }
        }
      } catch {
        next = { kind: "failed", reason: "network", pass };
      }
      await minWait;
      setState(next);
      if (next.kind === "success" && purpose === "access") setTimeout(() => router.replace(`/course/${offerId}`), 700);
    },
    [challengeId, offerId, purpose, router],
  );

  useEffect(() => {
    if (!open || started.current) return;
    started.current = true;
    (async () => {
      const passes = await getPassesForOffer(offerId).catch(() => [] as StoredPass[]);
      if (passes.length === 0) setState({ kind: "noPass" });
      else if (passes.length === 1) void submit(passes[0]);
      else setState({ kind: "choose", passes: [...passes].sort((a, b) => a.createdAt - b.createdAt) });
    })();
  }, [open, offerId, submit]);

  const checkin = purpose === "checkin";
  const passLine = (pass?: StoredPass) => (
    <div className="flex flex-col">
      <span className="text-body-strong break-words">{offerTitle}</span>
      {pass && <PassNumber value={fingerprint(pass.pubkeyHex)} />}
    </div>
  );

  // Accepted: full green.
  if (state.kind === "success") {
    return (
      <Signal tone="admit">
        <SignalVignette kind="admit" fp={fingerprint(state.pass.pubkeyHex)} label={t(checkin ? "success.checkin" : "success.access")} />
        <div className="flex flex-col gap-3">
          <h1 className="text-[56px] leading-[56px] font-semibold tracking-[-0.03em] text-balance">
            {t(checkin ? "success.checkin" : "success.access")}
          </h1>
          <p className="text-body-lg">{t(checkin ? "success.checkinHint" : "success.accessHint")}</p>
        </div>
        <div className="flex flex-col">
          <span className="text-body-strong break-words">{offerTitle}</span>
          <PassNumber value={fingerprint(state.pass.pubkeyHex)} size="lg" className={ON_SIGNAL} />
        </div>
      </Signal>
    );
  }

  // Denied: full red, the reason, the fix, one white button.
  if (state.kind === "failed" && DENIED.includes(state.reason)) {
    const reason = state.reason as "already_used" | "bad_signature" | "wrong_event" | "unknown_order";
    return (
      <Signal tone="deny">
        <SignalVignette kind="deny" fp={state.pass ? fingerprint(state.pass.pubkeyHex) : undefined} label={t("failed.title")} />
        <div className="flex flex-col gap-3">
          <h1 className="text-[56px] leading-[56px] font-semibold tracking-[-0.03em] text-balance">{t("failed.title")}</h1>
          <p className="text-title-md">{t(`reason.${reason}`)}</p>
          <p>{t(`fix.${reason}`)}</p>
        </div>
        {state.pass && <PassNumber value={fingerprint(state.pass.pubkeyHex)} size="lg" className={ON_SIGNAL} />}
        {checkin ? (
          <Link href="/my" className={buttonClass({ size: "lg", block: true, className: "is-on-signal" })}>
            {t("myPasses")}
          </Link>
        ) : (
          <Link href={`/o/${offerSlug}`} className={buttonClass({ size: "lg", block: true, className: "is-on-signal" })}>
            {t("backToOffer")}
          </Link>
        )}
      </Signal>
    );
  }

  // Not paid yet: a plain page, the title in warning.
  if (state.kind === "failed" && state.reason === "not_paid") {
    return (
      <Plain alert>
        <div className="flex flex-col gap-3">
          <h1 className="text-display-md text-balance text-warning">{t("notPaid.title")}</h1>
          <p className="text-text-muted">{t("notPaid.body")}</p>
        </div>
        {passLine(state.pass)}
        {state.pass && (
          <ButtonLink href={`/p/${encodeURIComponent(state.pass.orderId)}`} variant="primary" size="lg" block>
            {t("notPaid.check")}
          </ButtonLink>
        )}
      </Plain>
    );
  }

  // Stale code (the challenge closed before or while signing).
  if (state.kind === "closed" || (state.kind === "failed" && state.reason === "expired")) {
    const pass = state.kind === "failed" ? state.pass : undefined;
    return (
      <Plain alert={state.kind === "failed"}>
        <div className="flex flex-col gap-3">
          <h1 className="text-display-md text-balance">{t("stale.title")}</h1>
          <p className="text-text-muted">{t(checkin ? "stale.checkin" : "stale.access")}</p>
        </div>
        {passLine(pass)}
        {!checkin && (
          <ButtonLink href={`/o/${offerSlug}`} variant="primary" size="lg" block>
            {t("backToOffer")}
          </ButtonLink>
        )}
      </Plain>
    );
  }

  // Network trouble or rate limit: nothing was decided, offer a retry.
  if (state.kind === "failed") {
    return (
      <Plain alert>
        <div className="flex flex-col gap-3">
          <h1 className="text-display-md text-balance">{t("retryTitle")}</h1>
          <p className="text-text-muted">{t(`reason.${state.reason as "network" | "rate_limited"}`)}</p>
        </div>
        {passLine(state.pass)}
        {state.pass && (
          <Button variant="primary" size="lg" block onClick={() => submit(state.pass!)}>
            {t("retry")}
          </Button>
        )}
      </Plain>
    );
  }

  if (state.kind === "noPass") return <NoPass />;

  if (state.kind === "choose") {
    return (
      <main className="zp-narrow flex flex-1 flex-col gap-8 pt-6 pb-16">
        <div className="flex flex-col gap-3">
          <p className="text-body-sm text-text-muted">{t(checkin ? "heading.checkin" : "heading.access")}</p>
          <h1 className="text-display-md text-balance">{offerTitle}</h1>
          <p className="text-text-muted">{t("choose")}</p>
        </div>
        <ul className="zp-list zp-list--flush">
          {state.passes.map((p) => (
            <li key={p.orderId} className="!p-0">
              <button
                type="button"
                onClick={() => submit(p)}
                className="flex w-full items-baseline justify-between gap-4 py-3.5 text-left"
              >
                <PassNumber value={fingerprint(p.pubkeyHex)} size="lg" />
                <span className="text-body-sm whitespace-nowrap text-text-muted">
                  <ChosenDate ms={p.createdAt} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  // loading / submitting: "Signing…"
  const pass = state.kind === "submitting" ? state.pass : undefined;
  return (
    <Plain>
      <Spinner />
      <div className="flex flex-col gap-3">
        <h1 className="text-display-md">{t("signing")}</h1>
        <p className="text-text-muted">{t("signingBody")}</p>
      </div>
      {passLine(pass)}
    </Plain>
  );
}

function ChosenDate({ ms }: { ms: number }) {
  const locale = useLocale();
  const tag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  return <>{new Date(ms).toLocaleString(tag, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</>;
}

/** No pass in this browser: two steps to the backup link, the paste field on demand. */
function NoPass() {
  const t = useTranslations("challenge");
  const [pasting, setPasting] = useState(false);
  return (
    <Plain alert>
      <div className="flex flex-col gap-3">
        <h1 className="text-display-md text-balance">{t("noPass.title")}</h1>
        <p className="text-text-muted">{t("noPass.body")}</p>
      </div>
      <ol className="zp-list zp-list--flush">
        <li>
          <span className="w-4 flex-none font-mono text-text-muted">1</span>
          <span>{t("noPass.step1")}</span>
        </li>
        <li>
          <span className="w-4 flex-none font-mono text-text-muted">2</span>
          <span>{t("noPass.step2")}</span>
        </li>
      </ol>
      {pasting ? (
        <RestoreForm autoFocus />
      ) : (
        <div className="flex flex-col gap-1">
          <Button variant="primary" size="lg" block onClick={() => setPasting(true)}>
            {t("noPass.paste")}
          </Button>
          <ButtonLink href="/my" variant="text" block>
            {t("allPasses")}
          </ButtonLink>
        </div>
      )}
      <Note>{t("noPass.inApp")}</Note>
    </Plain>
  );
}

/** A plain page on bg, content anchored to the bottom (thumb zone). `alert`: the result is announced. */
function Plain({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <main className="zp-narrow flex min-h-[calc(100svh-8rem)] flex-1 flex-col justify-end gap-6 pt-6 pb-12">
      <div className="flex flex-col gap-6" role={alert ? "alert" : undefined}>
        {children}
      </div>
    </main>
  );
}

/** Full-bleed signal screen over the whole viewport, wordmark on top, result anchored to the bottom. */
function Signal({ tone, children }: { tone: "admit" | "deny"; children: ReactNode }) {
  const locale = useLocale();
  return (
    <main
      className={cx(
        "zp-signal zp-signal--phone fixed inset-0 z-[600] overflow-y-auto",
        tone === "deny" && "zp-signal--deny",
      )}
    >
      <div className="flex items-center justify-between text-label">
        <Link href="/" className="text-[17px] leading-6 font-semibold tracking-[-0.03em] text-signal-ink no-underline">
          ZPass
        </Link>
        <span aria-hidden>{locale === "kk" ? "KZ" : locale.toUpperCase()}</span>
      </div>
      {/* Desktop: the vignette left, verdict and action right, so it reads at a glance in one screen. */}
      <div
        className="mx-auto flex w-full max-w-[440px] flex-col gap-6 lg:my-auto lg:grid lg:max-w-[1040px] lg:grid-cols-2 lg:items-center lg:gap-x-16 lg:[&>*:first-child]:row-span-4 lg:[&>*:first-child]:justify-self-center lg:[&>*:not(:first-child)]:col-start-2"
        role="alert"
      >
        {children}
      </div>
    </main>
  );
}
