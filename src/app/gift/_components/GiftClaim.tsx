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
import { Button, ButtonLink, Note } from "@/components/ui";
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

  const card = meta && (
    <GiftCard type={meta.type} title={meta.title} when={meta.when} greeting={gift?.greeting} />
  );

  if (state === "loading") {
    return (
      <main className="zp-narrow pt-6 pb-16 lg:pt-12">
        <p className="text-text-muted" role="status">{t("loading")}</p>
      </main>
    );
  }

  if (state === "invalid" || state === "mismatch" || !meta) {
    return (
      <main className="zp-narrow flex flex-col gap-6 pt-6 pb-16 lg:pt-12">
        <h1 className="text-display-md text-balance">{t(`${state === "mismatch" || !meta ? "mismatch" : "invalid"}.title`)}</h1>
        <p className="zp-measure text-text-muted">{t(`${state === "mismatch" || !meta ? "mismatch" : "invalid"}.body`)}</p>
        <Link href="/my" className="self-start underline decoration-1 underline-offset-[3px]">{t("toMy")}</Link>
      </main>
    );
  }

  return (
    <main className="zp-narrow flex flex-col gap-8 pt-6 pb-16 lg:pt-12">
      <div className="flex flex-col gap-2">
        <p className="text-label text-accent-text uppercase tracking-[0.08em]">{t("kicker")}</p>
        <h1 className="text-display-md text-balance" role="status">{t(`${state}.title`)}</h1>
      </div>
      {card}

      {state === "ready" && (
        <div className="flex flex-col gap-4">
          <p className="zp-measure">{t("ready.body")}</p>
          {paid === false && <Note tone="alert">{t("notPaid")}</Note>}
          <Button variant="primary" size="lg" block loading={busy} onClick={accept}>{t("ready.accept")}</Button>
          {failed && <Note tone="alert">{t("ready.error")}</Note>}
          <Note>{t("ready.note")}</Note>
        </div>
      )}

      {state === "accepted" && (
        <div className="flex flex-col gap-4">
          <p className="zp-measure">{t("accepted.body")}</p>
          <ButtonLink href={`/p/${encodeURIComponent(orderId)}`} variant="primary" size="lg" block>
            {t("accepted.open")}
          </ButtonLink>
          <Note>{t("accepted.note")}</Note>
        </div>
      )}

      {state === "have" && (
        <div className="flex flex-col gap-4">
          <p className="zp-measure">{t("have.body")}</p>
          <ButtonLink href={`/p/${encodeURIComponent(orderId)}`} variant="primary" size="lg" block>
            {t("accepted.open")}
          </ButtonLink>
        </div>
      )}

      {state === "own" && (
        <div className="flex flex-col gap-4">
          <p className="zp-measure">{t("own.body")}</p>
          <ButtonLink href={`/gift/${encodeURIComponent(orderId)}/send`} size="lg" block>
            {t("back")}
          </ButtonLink>
        </div>
      )}
    </main>
  );
}
