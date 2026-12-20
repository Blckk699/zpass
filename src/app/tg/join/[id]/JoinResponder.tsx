"use client";
// Buyer side of #39: pick the pass stored in this browser, sign `ZPASS1|telegram|<id>|<offerId>`, and hand the
// result to the bot. Nothing is signed until the buyer taps, because joining shows their Telegram account.
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getPassesForOffer, type StoredPass } from "@/lib/pass-store";
import { fingerprint } from "@/lib/protocol";
import { signTgJoin } from "@/lib/tg/sign";
import type { JoinView } from "@/lib/tg/access";
import { Button, ButtonLink, Note, PassNumber, Spinner } from "@/components/ui";
import { Shield } from "@/components/art";
import { RestoreForm } from "@/components/pass/RestoreForm";

type Reason =
  | "not_paid"
  | "bound_elsewhere"
  | "bad_signature"
  | "wrong_offer"
  | "unknown_order"
  | "expired"
  | "membership_expired"
  | "network"
  | "rate_limited";
const KNOWN: Reason[] = ["not_paid", "bound_elsewhere", "bad_signature", "wrong_offer", "unknown_order", "expired", "membership_expired"];

type State =
  | { kind: "loading" }
  | { kind: "noPass" }
  | { kind: "ready"; passes: StoredPass[]; pass: StoredPass }
  | { kind: "signing"; pass: StoredPass }
  | { kind: "ok"; pass: StoredPass }
  | { kind: "failed"; reason: Reason; pass: StoredPass };

export function JoinResponder({ view, bot }: { view: JoinView; bot: string | null }) {
  const t = useTranslations("telegram.join");
  const chat = view.chatTitle ?? "Telegram";
  const open = view.status === "open";
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    if (!open) return;
    getPassesForOffer(view.offerId)
      .catch(() => [] as StoredPass[])
      .then((ps) => {
        const sorted = [...ps].sort((a, b) => a.createdAt - b.createdAt);
        setState(sorted.length ? { kind: "ready", passes: sorted, pass: sorted[0] } : { kind: "noPass" });
      });
  }, [open, view.offerId]);

  async function prove(pass: StoredPass, rebind = false) {
    setState({ kind: "signing", pass });
    try {
      const sig = await signTgJoin(pass.secretHex, view.id, view.offerId);
      const res = await fetch(`/api/tg/join/${view.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: pass.orderId, pubkey: pass.pubkeyHex, sig, ...(rebind ? { rebind: true } : {}) }),
      });
      if (res.status === 429) return setState({ kind: "failed", reason: "rate_limited", pass });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
      if (data?.ok) return setState({ kind: "ok", pass });
      setState({ kind: "failed", reason: KNOWN.includes(data?.reason as Reason) ? (data!.reason as Reason) : "network", pass });
    } catch {
      setState({ kind: "failed", reason: "network", pass });
    }
  }

  const botHref = bot ? `https://t.me/${bot}` : null;

  const header = (
    <div className="flex flex-col gap-3">
      <p className="text-label text-text-muted">{t("eyebrow")}</p>
      <h1 className="text-display-md text-balance break-words">{t("title", { chat })}</h1>
      <p className="text-body-lg text-text-muted">{t("lead", { offer: view.offerTitle })}</p>
      {/* #66: the same code is in the bot chat of the account that will get access. */}
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-label text-text-muted">{t("codeLabel")}</span>
        <span className="font-mono text-title-md tracking-[0.2em]">{view.code}</span>
      </p>
      <Note tone="alert">{t("codeCheck")}</Note>
    </div>
  );

  if (state.kind === "ok") {
    return (
      <main className="zp-narrow flex flex-1 flex-col justify-center gap-6 pt-6 pb-12">
        <section className="zp-block zp-block--green gap-6 overflow-hidden" role="alert">
          <Shield className="!w-20" />
          <h1 className="text-display-md">{t("okTitle")}</h1>
          <p className="text-body-lg">{t("okBody")}</p>
          <PassNumber value={fingerprint(state.pass.pubkeyHex)} size="lg" />
          {botHref && (
            <ButtonLink href={botHref} variant="ink" size="lg" block>
              {t("openBot")}
            </ButtonLink>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="zp-narrow flex flex-1 flex-col justify-center gap-6 pt-6 pb-12">
      <section className="zp-panel">
        {header}
        {!open && (
          <div className="flex flex-col gap-2" role="alert">
            <h2 className="text-title-md">{t("staleTitle")}</h2>
            <p className="text-text-muted">{t("staleBody")}</p>
          </div>
        )}

        {open && state.kind === "loading" && <Spinner />}

        {open && state.kind === "noPass" && (
          <div className="flex flex-col gap-4">
            <h2 className="text-title-md">{t("noPassTitle")}</h2>
            <p className="text-text-muted">{t("noPassBody")}</p>
            <RestoreForm />
            <ButtonLink href={`/o/${view.offerSlug}`} variant="text" block>
              {t("buy")}
            </ButtonLink>
          </div>
        )}

        {open && state.kind === "ready" && (
          <div className="flex flex-col gap-4">
            {state.passes.length > 1 && (
              <>
                <p className="text-text-muted">{t("choose")}</p>
                <ul className="zp-list zp-list--flush">
                  {state.passes.map((p) => (
                    <li key={p.orderId} className="!p-0">
                      <button
                        type="button"
                        aria-pressed={p.orderId === state.pass.orderId}
                        onClick={() => setState({ ...state, pass: p })}
                        className="flex w-full items-center justify-between gap-4 py-3 text-left"
                      >
                        <PassNumber value={fingerprint(p.pubkeyHex)} />
                        {p.orderId === state.pass.orderId && <span className="text-label text-accent-text">●</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {state.passes.length === 1 && <PassNumber value={fingerprint(state.pass.pubkeyHex)} size="lg" />}
            <Button variant="primary" size="lg" block onClick={() => prove(state.pass)}>
              {t("prove")}
            </Button>
          </div>
        )}

        {open && state.kind === "signing" && (
          <div className="flex items-center gap-3">
            <Spinner />
            <span>{t("signing")}</span>
          </div>
        )}

        {state.kind === "failed" && (
          <div className="flex flex-col gap-4" role="alert">
            <h2 className="text-title-md text-danger">{t("failTitle")}</h2>
            <p>{t(`reason.${state.reason}`)}</p>
            <PassNumber value={fingerprint(state.pass.pubkeyHex)} />
            {(state.reason === "network" || state.reason === "rate_limited") && (
              <Button variant="primary" size="lg" block onClick={() => prove(state.pass)}>
                {t("retry")}
              </Button>
            )}
            {state.reason === "bound_elsewhere" && (
              <div className="flex flex-col gap-3">
                <p className="text-body-sm">{t("moveBody", { code: view.code })}</p>
                <Button variant="default" size="lg" block onClick={() => prove(state.pass, true)}>
                  {t("move")}
                </Button>
              </div>
            )}
            {state.reason === "not_paid" && (
              <ButtonLink href={`/p/${encodeURIComponent(state.pass.orderId)}`} variant="default" size="lg" block>
                {t("checkPay")}
              </ButtonLink>
            )}
          </div>
        )}
      </section>

      <section className="zp-block zp-block--accent gap-3">
        <p className="text-body-strong">{t("privacy")}</p>
        <p className="text-body-sm">{t("onePass")}</p>
      </section>
      <Note className="text-center">ZPASS1 · testnet</Note>
    </main>
  );
}
