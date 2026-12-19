"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { signChallenge } from "@/lib/crypto";
import { getPassesForOffer, type StoredPass } from "@/lib/pass-store";
import { fingerprint, type ChallengePurpose } from "@/lib/protocol";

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
      try {
        const sig = await signChallenge(pass.secretHex, purpose, challengeId, offerId);
        const res = await fetch(`/api/challenges/${challengeId}/respond`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: pass.orderId, pubkey: pass.pubkeyHex, sig }),
        });
        if (res.status === 429) return setState({ kind: "failed", reason: "rate_limited", pass });
        const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
        if (data?.ok) {
          setState({ kind: "success", pass });
          if (purpose === "access") setTimeout(() => router.replace(`/course/${offerId}`), 700);
          return;
        }
        const reason = KNOWN.includes(data?.reason as Failure) ? (data!.reason as Failure) : "network";
        setState({ kind: "failed", reason, pass });
      } catch {
        setState({ kind: "failed", reason: "network", pass });
      }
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

  const heading = t(purpose === "checkin" ? "heading.checkin" : "heading.access");
  const backLink = (
    <Link href={`/o/${offerSlug}`} className="text-sm underline underline-offset-4">
      {t("backToOffer")}
    </Link>
  );

  if (state.kind === "success") {
    return (
      <Screen tone="ok">
        <Big>{t(purpose === "checkin" ? "success.checkin" : "success.access")}</Big>
        <p className="text-lg">{offerTitle}</p>
        <p className="font-mono text-base">{t("passNo", { fp: fingerprint(state.pass.pubkeyHex) })}</p>
        <p className="text-base opacity-90">{t(purpose === "checkin" ? "success.checkinHint" : "success.accessHint")}</p>
      </Screen>
    );
  }

  if (state.kind === "failed") {
    const retryable = state.reason === "network" || state.reason === "rate_limited";
    return (
      <Screen tone="bad">
        <Big>{t("failed.title")}</Big>
        <p className="text-lg">{t(`reason.${state.reason}`)}</p>
        {state.pass && <p className="font-mono text-sm opacity-90">{t("passNo", { fp: fingerprint(state.pass.pubkeyHex) })}</p>}
        {!retryable && (
          <p className="text-base opacity-90">{t(purpose === "checkin" ? "failed.checkinHint" : "failed.accessHint")}</p>
        )}
        {retryable && state.pass && (
          <button
            onClick={() => submit(state.pass!)}
            className="mt-2 rounded-xl bg-white px-6 py-3 text-lg font-semibold text-red-700 active:scale-[0.98]"
          >
            {t("retry")}
          </button>
        )}
        {purpose === "access" && !retryable && (
          <Link href={`/o/${offerSlug}`} className="mt-2 rounded-xl bg-white px-6 py-3 text-lg font-semibold text-red-700">
            {t("backToOffer")}
          </Link>
        )}
      </Screen>
    );
  }

  if (state.kind === "closed") {
    return (
      <Screen tone="neutral">
        <Big>{t("closed.title")}</Big>
        <p className="text-lg text-neutral-600">
          {t(purpose === "checkin" ? "closed.checkin" : "closed.access")}
        </p>
        {purpose === "access" && backLink}
      </Screen>
    );
  }

  if (state.kind === "noPass") {
    return (
      <Screen tone="neutral">
        <Big>{t("noPass.title")}</Big>
        <p className="text-lg text-neutral-700">{t("noPass.body")}</p>
        <p className="text-sm text-neutral-500">{t("noPass.hint")}</p>
        <Link href="/my" className="text-sm underline underline-offset-4">
          {t("noPass.myPasses")}
        </Link>
      </Screen>
    );
  }

  if (state.kind === "choose") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-6">
        <p className="text-sm uppercase tracking-wide text-neutral-500">{heading}</p>
        <h1 className="text-2xl font-semibold">{offerTitle}</h1>
        <p className="text-neutral-700">{t("choose")}</p>
        <ul className="flex flex-col gap-3">
          {state.passes.map((p) => (
            <li key={p.orderId}>
              <button
                onClick={() => submit(p)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-4 text-left active:bg-neutral-100"
              >
                <span className="block font-mono text-lg">{t("passNo", { fp: fingerprint(p.pubkeyHex) })}</span>
                <span className="block text-sm text-neutral-500">
                  {new Date(p.createdAt).toLocaleString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  return (
    <Screen tone="neutral">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-neutral-300 border-t-neutral-800" aria-hidden />
      <p className="text-sm uppercase tracking-wide text-neutral-500">{heading}</p>
      <Big>{t("checking")}</Big>
      <p className="text-lg text-neutral-600">{offerTitle}</p>
    </Screen>
  );
}

function Screen({ tone, children }: { tone: "ok" | "bad" | "neutral"; children: React.ReactNode }) {
  const bg = tone === "ok" ? "bg-green-600 text-white" : tone === "bad" ? "bg-red-600 text-white" : "bg-white text-neutral-900";
  return (
    <main className={`flex w-full flex-1 flex-col ${bg}`} role={tone === "neutral" ? undefined : "status"} aria-live="polite">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        {children}
      </div>
    </main>
  );
}

function Big({ children }: { children: React.ReactNode }) {
  return <h1 className="text-4xl font-bold leading-tight">{children}</h1>;
}
