"use client";
// /p/<orderId> (README "Pass"): the pass block first, then "At the door", "Backup link", "Payment" as plain
// sections. Without the key in this browser: a title and the restore field.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { fingerprint } from "@/lib/protocol";
import { importBackup, stripFragment } from "@/lib/pass-backup";
import { getPass, type StoredPass } from "@/lib/pass-store";
import { formatKzt } from "@/components/shell/format";
import { MembershipBox } from "@/components/membership/MembershipBox";
import { BackupLinkBox } from "./BackupLinkBox";
import { GiftPassNote } from "@/app/gift/_components/GiftPayPanel";
import { PassCard } from "./PassCard";
import { EmptyVignette } from "@/components/art/pages";
import { RestoreForm } from "./RestoreForm";
import "@/components/pay/pay.css";
import { StatusBadge, type PassStatus } from "./StatusBadge";
import { groupDigits, zec8, type PassMeta } from "./meta";

interface OrderInfo {
  status: PassStatus;
  fingerprint?: string;
  amountKzt?: number;
  receivedZat?: number;
  quoteZat?: number;
  txid?: string | null;
  blockHeight?: number | null;
}

export function PassView({ orderId, meta }: { orderId: string; meta: PassMeta | null }) {
  const t = useTranslations("pass");
  const locale = useLocale();
  const [state, setState] = useState<"loading" | "missing" | "ready">("loading");
  const [pass, setPass] = useState<StoredPass | null>(null);
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [importFailed, setImportFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      let p: StoredPass | null = null;
      const hash = window.location.hash;
      if (hash) {
        try {
          p = await importBackup(orderId, hash);
          if (p) stripFragment();
          else setImportFailed(true);
        } catch {
          setImportFailed(true);
        }
      }
      if (!p) p = (await getPass(orderId).catch(() => undefined)) ?? null;
      if (!alive) return;
      setPass(p);
      setState(p ? "ready" : "missing");
    })();
    return () => {
      alive = false;
    };
  }, [orderId]);

  // Poll order status until paid. Only the order id is sent: the secret lives in IndexedDB / the URL fragment.
  useEffect(() => {
    if (state === "loading") return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    async function tick() {
      let next: OrderInfo | null = null;
      try {
        const r = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" });
        if (r.ok) {
          const d = await r.json();
          next = {
            status: d.status,
            fingerprint: d.fingerprint,
            amountKzt: d.amountKzt,
            receivedZat: d.receivedZat,
            quoteZat: d.quoteZat,
            txid: d.txid,
            blockHeight: d.blockHeight,
          };
        }
      } catch {
        /* offline: keep last known state */
      }
      if (!alive) return;
      if (next) setOrder(next);
      if (next?.status !== "paid") timer = setTimeout(tick, 4000);
    }
    tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [orderId, state]);

  if (state === "loading") {
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-10">
        <div className="zp-buy" role="status" aria-label={t("loading")}>
          <div className="zp-skel h-64 rounded-3xl" aria-hidden />
          <div className="zp-skel h-48 rounded-3xl max-lg:hidden" aria-hidden />
        </div>
      </main>
    );
  }

  if (!pass) {
    return (
      <main className="zp-narrow flex flex-col gap-8 pt-6 pb-16 lg:pt-12">
        <EmptyVignette label={meta?.title ?? t("title")} />
        <div className="flex flex-col gap-3">
          <h1 className="text-display-md text-balance">{t("missing.title")}</h1>
          <p className="text-text-muted">{t("missing.body")}</p>
        </div>
        <RestoreForm initialError={importFailed} />
        <Link href="/my" className="self-start underline decoration-1 underline-offset-[3px]">
          {t("allPasses")}
        </Link>
      </main>
    );
  }

  const fp = order?.fingerprint ?? fingerprint(pass.pubkeyHex);
  const title = meta?.title ?? pass.offerTitle ?? t("untitled");
  const paid = order?.status === "paid";
  return (
    <main className="zp-container pt-6 pb-16 lg:pt-10">
      <h1 className="sr-only">{t("title")}</h1>
      <div className="zp-buy">
      <div className="zp-buy__main">
      <PassCard
        type={meta?.type}
        title={title}
        when={meta?.when}
        fingerprint={fp}
        own
        status={<StatusBadge status={order?.status ?? "unknown"} donation={meta?.type === "fundraiser"} />}
      />

      <MembershipBox orderId={orderId} pass={pass} status={order?.status} />

      {meta?.type !== "fundraiser" && meta?.type !== "course" && (
        <section className="zp-sec" aria-labelledby="door-title">
          <h2 id="door-title">{t("atDoor.title")}</h2>
          <p className="zp-measure">{t("atDoor.body")}</p>
        </section>
      )}

      </div>
      <div className="zp-buy__side">
      {pass.gift && <GiftPassNote orderId={orderId} />}
      <BackupLinkBox pass={pass} />

      {paid && order && (
        <section className="zp-sec" aria-labelledby="payment-title">
          <h2 id="payment-title">{t("payment.title")}</h2>
          <dl className="zp-kv zp-kv--split">
            <dt>{t("payment.paid")}</dt>
            <dd>
              <span className="font-mono">{zec8(order.receivedZat ?? order.quoteZat ?? 0)} ZEC</span>
              {order.amountKzt != null && <span className="text-text-muted">{" · "}{formatKzt(order.amountKzt, locale)}</span>}
            </dd>
            {order.blockHeight != null && (
              <>
                <dt>{t("payment.block")}</dt>
                <dd className="font-mono">{groupDigits(order.blockHeight)}</dd>
              </>
            )}
            {order.txid && (
              <>
                <dt>{t("payment.tx")}</dt>
                <dd className="font-mono" title={order.txid}>
                  {order.txid.slice(0, 4)}…{order.txid.slice(-4)}
                </dd>
              </>
            )}
          </dl>
        </section>
      )}

      <Link href="/my" className="self-start underline decoration-1 underline-offset-[3px]">
        {t("allPasses")}
      </Link>
      </div>
      </div>
    </main>
  );
}
