"use client";
// /gift/<orderId>#k=…&o=…&m=… (#42): the recipient sees the gift card and accepts it. Accepting imports the pass
// key into this browser (same as restoring a backup link) and removes the fragment from the address bar.
// The fragment is never sent to the server; we only fetch the order's public status to check the key matches.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { pubkeyFromSecret } from "@/lib/crypto";
import { fingerprint } from "@/lib/protocol";
import { parseGiftFragment, type GiftFragment } from "@/lib/gift-link";
import { stripFragment } from "@/lib/pass-backup";
import { getPass, savePass } from "@/lib/pass-store";
import { Button, ButtonLink, Icon, Note } from "@/components/ui";
import { Padlock } from "@/components/art";
import { GiftVignette } from "@/components/art/pages";
import type { PassMeta } from "@/components/pass/meta";
import { GiftCard } from "./GiftCard";

type State = "loading" | "invalid" | "mismatch" | "own" | "have" | "ready" | "accepted";

export function GiftClaim({ orderId, meta }: { orderId: string; meta: PassMeta | null }) {
  const t = useTranslations("gift.claim");
  const [state, setState] = useState<State>("loading");
  const [gift, setGift] = useState<GiftFragment | null>(null);
  const [paid, setPaid] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const frag = parseGiftFragment(window.location.hash);
      const existing = await getPass(orderId).catch(() => undefined);
      if (!alive) return;
      if (!frag) {
        setState(existing && !existing.gift ? "have" : "invalid");
        return;
      }
      setGift(frag);
      if (!meta || frag.offerId !== meta.offerId) {
        setState("mismatch");
        return;
      }
      // The key must belong to this order: compare fingerprints with the order's public status.
      let orderFp: string | undefined;
      try {
        const r = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" });
        if (r.ok) {
          const d = (await r.json()) as { status?: string; fingerprint?: string };
          orderFp = d.fingerprint;
          if (alive) setPaid(d.status === "paid");
        }
      } catch {
        /* offline: skip the check, the pass page verifies later */
      }
      const ownFp = fingerprint(await pubkeyFromSecret(frag.secretHex));
      if (!alive) return;
      if (orderFp && orderFp !== ownFp) setState("mismatch");
      else if (existing?.gift) setState("own");
      else if (existing) setState("have");
      else setState("ready");
    })();
    return () => {
      alive = false;
    };
  }, [orderId, meta]);

  async function accept() {
    if (!gift || !meta) return;
    setBusy(true);
    setFailed(false);
    try {
      await savePass({
        orderId,
        offerId: gift.offerId,
        offerTitle: meta.title,
        secretHex: gift.secretHex,
        pubkeyHex: await pubkeyFromSecret(gift.secretHex),
        createdAt: Date.now(),
      });
      stripFragment();
      setState("accepted");
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  if (state === "loading") {
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-12">
        <p className="zp-center text-text-muted" role="status">{t("loading")}</p>
      </main>
    );
  }

  if (state === "invalid" || state === "mismatch" || !meta) {
    const k = state === "mismatch" || !meta ? "mismatch" : "invalid";
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-12">
        <div className="zp-center zp-panel items-start">
          <Padlock className="!w-20" />
          <h1 className="text-display-md text-balance">{t(`${k}.title`)}</h1>
          <p className="zp-measure text-text-muted">{t(`${k}.body`)}</p>
          <Link href="/my" className="underline decoration-1 underline-offset-[3px]">{t("toMy")}</Link>
        </div>
      </main>
    );
  }

  const opening = state === "ready";
  return (
    <main className="zp-container pt-6 pb-16 lg:pt-12">
      <div className="zp-split">
        <GiftCard
          type={meta.type}
          title={meta.title}
          when={meta.when}
          greeting={gift?.greeting}
          className={opening ? "motion-safe:animate-[zp-rise_500ms_ease-out_both]" : undefined}
        />
        <div className="zp-panel justify-center">
          <div className="flex flex-col gap-3">
            <GiftVignette className="mb-2" title={meta.title} label="/gift/····" />
            <p className="text-label font-semibold uppercase tracking-[0.08em] text-accent-text">{t("kicker")}</p>
            <h1 className="text-display-md text-balance lg:text-display-lg" role="status">{t(`${state}.title`)}</h1>
          </div>

          {state === "ready" && (
            <>
              <p className="zp-measure text-body-lg">{t("ready.body")}</p>
              {paid === false && <Note tone="alert">{t("notPaid")}</Note>}
              <Button variant="primary" size="lg" block loading={busy} onClick={accept}>{t("ready.accept")}</Button>
              {failed && <Note tone="alert">{t("ready.error")}</Note>}
              <Note>{t("ready.note")}</Note>
            </>
          )}

          {state === "accepted" && (
            <>
              <ul className="zp-ticks text-body-lg">
                <li><span className="zp-tick" aria-hidden><Icon name="check" /></span>{t("accepted.body")}</li>
                <li><span className="zp-tick" aria-hidden><Icon name="check" /></span>{t("accepted.note")}</li>
              </ul>
              <ButtonLink href={`/p/${encodeURIComponent(orderId)}`} variant="primary" size="lg" block>
                {t("accepted.open")}
              </ButtonLink>
            </>
          )}

          {state === "have" && (
            <>
              <p className="zp-measure text-body-lg">{t("have.body")}</p>
              <ButtonLink href={`/p/${encodeURIComponent(orderId)}`} variant="primary" size="lg" block>
                {t("accepted.open")}
              </ButtonLink>
            </>
          )}

          {state === "own" && (
            <>
              <p className="zp-measure text-body-lg">{t("own.body")}</p>
              <ButtonLink href={`/gift/${encodeURIComponent(orderId)}/send`} variant="primary" size="lg" block>
                {t("back")}
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
