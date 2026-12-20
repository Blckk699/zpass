"use client";
// /p/<orderId> (README "Pass"): the pass block first, then "At the door", "Backup link", "Payment" as plain
// sections. Without the key in this browser: a title and the restore field.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { fingerprint } from "@/lib/protocol";
import { readBackup, stripFragment } from "@/lib/pass-backup";
import { getPass, savePass, type StoredPass } from "@/lib/pass-store";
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
  // #65: a link whose key does not belong to this order is refused; a different key already stored here is only
  // replaced after the person confirms.
  const [mismatch, setMismatch] = useState(false);
  const [conflict, setConflict] = useState<StoredPass | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      let p: StoredPass | null = null;
      const hash = window.location.hash;
      if (hash) {
        try {
          const cand = await readBackup(orderId, hash);
          stripFragment();
          if (!cand) setImportFailed(true);
          else {
            const orderFp = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" })
              .then((r) => (r.ok ? (r.json() as Promise<{ fingerprint?: string }>) : null))
              .then((d) => d?.fingerprint ?? null)
              .catch(() => null);
            const existing = (await getPass(orderId).catch(() => undefined)) ?? null;
            if (orderFp && orderFp !== fingerprint(cand.pubkeyHex)) {
              if (alive) setMismatch(true);
            } else if (existing && existing.pubkeyHex !== cand.pubkeyHex) {
              if (alive) setConflict(cand);
            } else if (!existing) {
              await savePass(cand);
              p = cand;
            }
          }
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
        {mismatch && <p role="alert" className="zp-alert">{t("import.mismatch")}</p>}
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
      {mismatch && <p role="alert" className="zp-alert">{t("import.mismatch")}</p>}
      {conflict && (
        <section role="alert" className="flex flex-col gap-3">
          <p className="zp-alert">{t("import.conflict")}</p>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              className="zp-btn zp-btn--primary"
              onClick={async () => {
                await savePass(conflict).catch(() => undefined);
                setPass(conflict);
                setConflict(null);
              }}
            >
              {t("import.replace")}
            </button>
            <button type="button" className="zp-btn zp-btn--text" onClick={() => setConflict(null)}>
              {t("import.keep")}
            </button>
          </div>
        </section>
      )}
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
