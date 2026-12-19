"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";
import type { OrderPublic, PayView } from "@/lib/orders";
import { zatToZec } from "@/lib/protocol";
import { getPass, type StoredPass } from "@/lib/pass-store";
import { BackupLinkBox } from "@/components/pass/BackupLinkBox";
import { StatusBadge } from "@/components/pass/StatusBadge";

const POLL_MS = 3000;

/** Current time, ticking; null during SSR and hydration so the countdown never mismatches. */
function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [intervalMs]);
  return now;
}

function mmss(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard
          .writeText(text)
          .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          })
          .catch(() => {})
      }
      className="flex-1 rounded-xl border border-black dark:border-white px-4 py-3 text-sm font-semibold active:opacity-80"
    >
      {copied ? done : label}
    </button>
  );
}

export function PayScreen({ initial }: { initial: PayView }) {
  const t = useTranslations("pay");
  const locale = useLocale();
  const [order, setOrder] = useState<OrderPublic>(initial);
  const [qr, setQr] = useState<string | null>(null);
  const [pass, setPass] = useState<StoredPass | null | undefined>(undefined);
  const now = useNow();

  const kzt = useMemo(() => new Intl.NumberFormat(locale === "kk" ? "kk-KZ" : locale), [locale]);

  useEffect(() => {
    QRCode.toDataURL(initial.uri, { errorCorrectionLevel: "M", margin: 2, width: 320 })
      .then(setQr)
      .catch(() => setQr(null));
  }, [initial.uri]);

  useEffect(() => {
    getPass(initial.id)
      .then((p) => setPass(p ?? null))
      .catch(() => setPass(null));
  }, [initial.id]);

  useEffect(() => {
    if (order.status === "paid") return;
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/orders/${initial.id}`, { cache: "no-store" });
        if (res.ok && !stop) setOrder(await res.json());
      } catch {
        /* offline: keep polling */
      }
    };
    const id = setInterval(tick, POLL_MS);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [initial.id, order.status]);

  const left = now === null ? null : order.expiresAt - now;
  const paid = order.status === "paid";
  const received = zatToZec(order.receivedZat);

  return (
    <main className="mx-auto w-full max-w-md space-y-5 p-4 sm:p-6">
      <header className="space-y-1">
        <p className="text-sm text-zinc-500">{t("title")}</p>
        <h1 className="text-2xl font-bold leading-tight">{initial.offerTitle}</h1>
      </header>

      <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <StatusBadge status={order.status} />
          {!paid && left !== null && <span className="font-mono text-sm tabular-nums">{left > 0 ? mmss(left) : "0:00"}</span>}
        </div>
        <p className={`text-lg font-semibold ${paid ? "text-emerald-700" : order.status === "underpaid" ? "text-red-700" : ""}`}>
          {order.status === "underpaid"
            ? t("status.underpaid", { received, quote: initial.quoteZec })
            : t(`status.${order.status}`)}
        </p>
        {order.receivedZat > 0 && order.status !== "underpaid" && (
          <p className="text-sm text-zinc-600">{t("received", { received })}</p>
        )}
        {order.txid && (
          <p className="break-all font-mono text-xs text-zinc-500">
            {t("txid")}: {order.txid}
            {order.blockHeight ? ` · ${t("block", { height: order.blockHeight })}` : ""}
          </p>
        )}
        {order.memoPubkeyMatch === false && <p className="text-sm text-amber-800">{t("memoMismatch")}</p>}
        <p className="text-xs text-zinc-500">{t("fingerprint", { fp: order.fingerprint })}</p>
        {paid && (
          <Link
            href={`/p/${initial.id}`}
            className="block rounded-xl bg-emerald-600 px-4 py-3 text-center font-semibold text-white active:opacity-80"
          >
            {t("openPass")}
          </Link>
        )}
      </section>

      {!paid && (
        <section className="space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700">
          <div>
            <p className="text-sm text-zinc-500">{t("amount")}</p>
            <p className="font-mono text-3xl font-bold tabular-nums">{initial.quoteZec} ZEC</p>
            <p className="text-zinc-600">{t("approx", { kzt: kzt.format(initial.amountKzt) })}</p>
            <p className="text-xs text-zinc-500">{t("rate", { rate: kzt.format(Math.round(initial.rateKzt)) })}</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="text-sm font-medium">{t("scan")}</p>
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={t("scan")} width={288} height={288} className="h-72 w-72 rounded-lg bg-white" />
            ) : (
              <div className="h-72 w-72 animate-pulse rounded-lg bg-zinc-100" />
            )}
          </div>
          <a
            href={initial.uri}
            className="block rounded-xl bg-black px-4 py-3 text-center font-semibold text-white dark:bg-white dark:text-black active:opacity-80"
          >
            {t("openWallet")}
          </a>
          <div className="flex gap-2">
            <CopyButton text={initial.uri} label={t("copyUri")} done={t("copied")} />
          </div>
          {left !== null && (
            <p className="text-sm text-zinc-600">{left > 0 ? t("expiresIn", { time: mmss(left) }) : t("expired")}</p>
          )}
          <p className="text-xs text-zinc-500">{t("memoNote")}</p>
        </section>
      )}

      {pass === undefined ? null : pass ? (
        <BackupLinkBox pass={pass} />
      ) : (
        <section className="space-y-2 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4">
          <h2 className="font-bold">{t("savePass")}</h2>
          <p className="text-sm text-amber-900">{t("passMissing")}</p>
          <Link href={`/p/${initial.id}`} className="text-sm font-semibold underline">
            {t("openPass")}
          </Link>
        </section>
      )}

      <footer className="space-y-2 text-xs text-zinc-500">
        <p>{t("wallets")}</p>
        <p>{t("testnetNote")}</p>
        <Link href={`/o/${initial.offerSlug}`} className="underline">
          {t("back")}
        </Link>
      </footer>
    </main>
  );
}
