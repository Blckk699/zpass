"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { fingerprint } from "@/lib/protocol";
import { importBackup, stripFragment } from "@/lib/pass-backup";
import { getPass, type StoredPass } from "@/lib/pass-store";
import { BackupLinkBox } from "./BackupLinkBox";
import { StatusBadge, type PassStatus } from "./StatusBadge";

interface OrderInfo {
  status: PassStatus;
  fingerprint?: string;
}

export function PassView({ orderId }: { orderId: string }) {
  const t = useTranslations("pass");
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
          next = { status: d.status, fingerprint: d.fingerprint };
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

  if (state === "loading") return <p className="p-6 text-zinc-500">{t("loading")}</p>;

  if (!pass) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-6 text-center">
        <h1 className="text-2xl font-bold">{t("missing.title")}</h1>
        <p className="text-zinc-600">{importFailed ? t("missing.badLink") : t("missing.body")}</p>
        <Link href="/my" className="inline-block underline">{t("my.title")}</Link>
      </main>
    );
  }

  const fp = order?.fingerprint ?? fingerprint(pass.pubkeyHex);
  return (
    <main className="mx-auto max-w-md space-y-5 p-4 sm:p-6">
      <header className="space-y-2">
        <p className="text-sm text-zinc-500">{t("title")}</p>
        <h1 className="text-2xl font-bold break-words">{pass.offerTitle ?? t("untitled")}</h1>
        <StatusBadge status={order?.status ?? "unknown"} />
        {order && order.status !== "paid" && <p className="text-sm text-zinc-500">{t("polling")}</p>}
      </header>
      <p className="text-sm">
        {t("fingerprint")}: <code className="rounded bg-zinc-100 px-2 py-1 font-mono">{fp}</code>
      </p>
      <BackupLinkBox pass={pass} />
      <Link href="/my" className="block text-center underline text-sm">{t("my.title")}</Link>
    </main>
  );
}
