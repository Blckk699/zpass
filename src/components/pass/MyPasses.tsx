"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { fingerprint } from "@/lib/protocol";
import { listPasses, type StoredPass } from "@/lib/pass-store";
import { StatusBadge, type PassStatus } from "./StatusBadge";

function Row({ pass }: { pass: StoredPass }) {
  const t = useTranslations("pass");
  const [status, setStatus] = useState<PassStatus>("unknown");
  useEffect(() => {
    let alive = true;
    fetch(`/api/orders/${encodeURIComponent(pass.orderId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && d?.status && setStatus(d.status))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pass.orderId]);
  return (
    <li>
      <Link href={`/p/${encodeURIComponent(pass.orderId)}`} className="flex items-center justify-between gap-3 rounded-xl border p-4 active:bg-zinc-50">
        <div className="min-w-0">
          <p className="truncate font-semibold">{pass.offerTitle ?? t("untitled")}</p>
          <p className="font-mono text-xs text-zinc-500">{fingerprint(pass.pubkeyHex)}</p>
        </div>
        <StatusBadge status={status} />
      </Link>
    </li>
  );
}

export function MyPasses() {
  const t = useTranslations("pass");
  const [passes, setPasses] = useState<StoredPass[] | null>(null);
  useEffect(() => {
    listPasses().then((p) => setPasses(p.sort((a, b) => b.createdAt - a.createdAt))).catch(() => setPasses([]));
  }, []);
  return (
    <main className="mx-auto max-w-md space-y-4 p-4 sm:p-6">
      <h1 className="text-2xl font-bold">{t("my.title")}</h1>
      {passes === null ? (
        <p className="text-zinc-500">{t("loading")}</p>
      ) : passes.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-center text-zinc-600">
          <p className="font-semibold">{t("my.emptyTitle")}</p>
          <p className="text-sm">{t("my.emptyBody")}</p>
        </div>
      ) : (
        <ul className="space-y-2">{passes.map((p) => <Row key={p.orderId} pass={p} />)}</ul>
      )}
    </main>
  );
}
