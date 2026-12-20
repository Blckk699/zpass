"use client";
// ZPass AI console (#38). Finds the pass of this credit pack in IndexedDB, shows its balance, and sends each
// request signed by the pass key (src/lib/ai/protocol.ts). Without a pass: how it works + the buy button.
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getPassesForOffer, type StoredPass } from "@/lib/pass-store";
import { fingerprint } from "@/lib/protocol";
import { signAiRequest, AI_MAX_INPUT, type AiLang, type AiProduct } from "@/lib/ai/protocol";
import { startPurchase } from "@/components/pay/startPurchase";
import { Button, ButtonLink, Field, Note, PassNumber, Select, Status, Surface, Textarea } from "@/components/ui";

interface Balance {
  status: "awaiting" | "seen" | "paid" | "underpaid";
  credits: number;
  remaining: number;
}

export function AiConsole({ offerId, offerTitle, credits, configured }: { offerId: string; offerTitle: string; credits: number; configured: boolean }) {
  const t = useTranslations("ai");
  const [pass, setPass] = useState<StoredPass | null | undefined>(undefined);
  const [bal, setBal] = useState<Balance | null>(null);
  const [product, setProduct] = useState<AiProduct>("tutor");
  const [target, setTarget] = useState<AiLang>("ru");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [buying, setBuying] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);

  const refresh = useCallback(
    async (p: StoredPass) => {
      const res = await fetch(`/api/ai/${offerId}/balance?orderId=${p.orderId}`, { cache: "no-store" }).catch(() => null);
      if (res?.ok) setBal((await res.json()) as Balance);
    },
    [offerId],
  );

  useEffect(() => {
    let alive = true;
    getPassesForOffer(offerId)
      .then((ps) => {
        if (!alive) return;
        const p = ps.sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
        setPass(p);
        if (p) void refresh(p);
      })
      .catch(() => alive && setPass(null));
    return () => {
      alive = false;
    };
  }, [offerId, refresh]);

  // While the payment is pending, poll the pass status.
  useEffect(() => {
    if (!pass || !bal || bal.status === "paid") return;
    const id = setInterval(() => void refresh(pass), 5000);
    return () => clearInterval(id);
  }, [pass, bal, refresh]);

  async function buy() {
    setBuying(true);
    setErr(null);
    try {
      await startPurchase(offerId, undefined, { offerTitle });
    } catch {
      setErr("buyError");
      setBuying(false);
    }
  }

  async function send() {
    if (!pass || !text.trim()) return;
    setBusy(true);
    setErr(null);
    setAnswer(null);
    try {
      const body = await signAiRequest(
        pass.secretHex,
        offerId,
        pass.orderId,
        product === "translate" ? { product, text, target } : { product, text },
      );
      const res = await fetch(`/api/ai/${offerId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const r = (await res.json().catch(() => ({}))) as { ok?: boolean; answer?: string; remaining?: number; error?: string };
      if (typeof r.remaining === "number") setBal((b) => (b ? { ...b, remaining: r.remaining! } : b));
      if (r.ok && r.answer) setAnswer(r.answer);
      else setErr(`errors.${r.error ?? "network"}`);
    } catch {
      setErr("errors.network");
    } finally {
      setBusy(false);
    }
  }

  if (pass === undefined) return <p className="text-text-muted">{t("loading")}</p>;

  if (!pass) {
    return (
      <section className="flex flex-col gap-6">
        <h2 className="text-title-lg">{t("howTitle")}</h2>
        <ol className="zp-flow zp-flow--sm">
          {(["1", "2", "3"] as const).map((k, i) => (
            <li key={k}>
              <span className="zp-flow__n" aria-hidden>{i + 1}</span>
              <h3>{t(`how.${k}.title`, { n: credits })}</h3>
              <p className="text-text-muted">{t(`how.${k}.body`)}</p>
            </li>
          ))}
        </ol>
        <Button variant="primary" size="lg" className="self-start" loading={buying} onClick={buy}>
          {t("buy", { n: credits })}
        </Button>
        {err && <p role="alert" className="text-body-sm text-danger">{t(err)}</p>}
      </section>
    );
  }

  const paid = bal?.status === "paid";
  const empty = paid && bal.remaining <= 0;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PassNumber value={fingerprint(pass.pubkeyHex)} size="sm" own ownLabel={t("yourPass")} />
        {bal && (
          <p className="flex items-baseline gap-2">
            {paid ? (
              <>
                <span className="font-mono text-amount-xl">{bal.remaining}</span>
                <span className="text-text-muted">{t("creditsLeft", { total: bal.credits })}</span>
              </>
            ) : (
              <Status kind={bal.status === "seen" ? "seen" : "awaiting"}>{t("waitingPayment")}</Status>
            )}
          </p>
        )}
      </div>

      {bal && !paid && (
        <div className="flex flex-col gap-2">
          <Note>{t("payFirst")}</Note>
          <ButtonLink href={`/pay/${pass.orderId}`} variant="text" className="self-start">{t("toPayment")}</ButtonLink>
        </div>
      )}

      {paid && (
        <>
          <div role="tablist" aria-label={t("productLabel")} className="zp-tabs">
            {(["tutor", "translate"] as const).map((p) => (
              <button
                key={p}
                role="tab"
                type="button"
                className="zp-tab"
                aria-selected={product === p}
                onClick={() => {
                  setProduct(p);
                  setAnswer(null);
                  setErr(null);
                }}
              >
                {t(`products.${p}`)}
              </button>
            ))}
          </div>
          <p className="text-body-sm text-text-muted">{t(`products.${product}Hint`)}</p>

          {product === "translate" && (
            <Field label={t("target")}>
              {(p) => (
                <Select {...p} value={target} onChange={(e) => setTarget(e.target.value as AiLang)}>
                  <option value="en">English</option>
                  <option value="ru">Русский</option>
                  <option value="kk">Қазақша</option>
                </Select>
              )}
            </Field>
          )}
          <Field label={t(product === "tutor" ? "question" : "textToTranslate")} hint={t("signedHint")}>
            {(p) => (
              <Textarea
                {...p}
                value={text}
                maxLength={AI_MAX_INPUT}
                placeholder={t(product === "tutor" ? "questionPlaceholder" : "translatePlaceholder")}
                onChange={(e) => setText(e.target.value)}
              />
            )}
          </Field>
          <Button variant="primary" size="lg" className="self-start" loading={busy} disabled={!configured || empty || !text.trim()} onClick={send}>
            {t("send")}
          </Button>
          {empty && (
            <div className="flex flex-col gap-2">
              <Note>{t("empty")}</Note>
              <Button variant="ink" className="self-start" loading={buying} onClick={buy}>{t("buyMore", { n: credits })}</Button>
            </div>
          )}
          {err && <p role="alert" className="text-body-sm text-danger">{t(err)}</p>}
          {answer && (
            <Surface aria-label={t("answer")}>
              <p className="whitespace-pre-wrap">{answer}</p>
            </Surface>
          )}
        </>
      )}
    </section>
  );
}
