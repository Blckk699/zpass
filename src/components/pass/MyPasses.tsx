"use client";
// /my (README "PassRow", "EmptyState"): frameless rows with hairlines — title, then type and number, status at the
// right; the whole row is a link. Empty: a title, one sentence, "Open the demo" and the restore field on demand.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ButtonLink, Button, Kind, Note, PassNumber } from "@/components/ui";
import type { OfferType } from "@/db/schema";
import { fingerprint } from "@/lib/protocol";
import { listPasses, type StoredPass } from "@/lib/pass-store";
import { offerKinds } from "@/app/my/actions";
import { EmptyVignette } from "@/components/art/pages";
import { RestoreForm } from "./RestoreForm";
import { StatusBadge, type PassStatus } from "./StatusBadge";

function Row({ pass, kind }: { pass: StoredPass; kind?: OfferType }) {
  const t = useTranslations("pass");
  const to = useTranslations("offer.type");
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
    <Link href={`/p/${encodeURIComponent(pass.orderId)}`}>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-title-sm break-words">{pass.offerTitle ?? t("untitled")}</span>
        <span className="flex flex-wrap items-baseline gap-x-3">
          {kind && <Kind>{to(kind)}</Kind>}
          <PassNumber value={fingerprint(pass.pubkeyHex)} />
        </span>
      </span>
      <StatusBadge status={status} donation={kind === "fundraiser"} />
    </Link>
  );
}

export function MyPasses() {
  const t = useTranslations("pass");
  const [passes, setPasses] = useState<StoredPass[] | null>(null);
  const [kinds, setKinds] = useState<Record<string, OfferType>>({});
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    listPasses()
      .then((p) => {
        setPasses(p.sort((a, b) => b.createdAt - a.createdAt));
        if (p.length) offerKinds(p.map((x) => x.offerId)).then(setKinds, () => {});
      })
      .catch(() => setPasses([]));
  }, []);

  if (passes !== null && passes.length === 0) {
    return (
      <main className="zp-narrow flex flex-col gap-8 pt-6 pb-16 lg:pt-12">
        <EmptyVignette label={t("my.title")} count="0" />
        <div className="flex flex-col gap-3">
          <h1 className="text-display-md text-balance">{t("my.emptyTitle")}</h1>
          <p className="text-text-muted">{t("my.emptyBody")}</p>
        </div>
        {restoring ? (
          <RestoreForm autoFocus />
        ) : (
          <div className="flex flex-col gap-1">
            <ButtonLink href="/o/demo-meetup" variant="primary" size="lg" block>
              {t("my.openDemo")}
            </ButtonLink>
            <Button variant="text" block onClick={() => setRestoring(true)}>
              {t("my.haveBackup")}
            </Button>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="zp-narrow flex flex-col gap-8 pt-6 pb-16 lg:pt-12">
      <h1 className="text-display-md">{t("my.title")}</h1>
      {passes === null ? (
        <div className="flex flex-col gap-3" role="status" aria-label={t("loading")}>
          {[0, 1, 2].map((i) => <div key={i} className="zp-skel h-14 rounded-xl" aria-hidden />)}
        </div>
      ) : (
        <nav aria-label={t("my.title")} className="zp-list zp-list--flush">
          {passes.map((p) => (
            <Row key={p.orderId} pass={p} kind={kinds[p.offerId]} />
          ))}
        </nav>
      )}
      <Note>{t("my.note")}</Note>
    </main>
  );
}
