"use client";
// Pass page section for memberships (#41): valid-until and Renew. Renders nothing for one-off passes.
// Renew = a new order for the same offer with the SAME pubkey (the ZPASS1 memo carries it); the key is stored again
// under the new order id, so /pay and /p of the renewal work like any purchase.
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { savePass, type StoredPass } from "@/lib/pass-store";
import { Button } from "@/components/ui/Button";
import { Status } from "@/components/ui/Status";
import { formatValidUntil } from "./format";

interface View {
  offerId: string;
  validityDays: number;
  validFrom: number | null;
  validUntil: number | null;
  active: boolean;
  payments: number;
}

export function MembershipBox({ orderId, pass, status }: { orderId: string; pass: StoredPass; status?: string }) {
  const t = useTranslations("membership.pass");
  const locale = useLocale();
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  // Refetch when the order's status changes (a renewal that just got paid extends the period).
  useEffect(() => {
    let alive = true;
    fetch(`/api/memberships/${encodeURIComponent(orderId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<View>) : null))
      .then((v) => alive && setView(v))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [orderId, status]);

  if (!view) return null;

  async function renew() {
    if (!view) return;
    setBusy(true);
    setErr(false);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId: view.offerId, pubkey: pass.pubkeyHex }),
      });
      const body = (await res.json().catch(() => ({}))) as { orderId?: string; offerTitle?: string };
      if (!res.ok || !body.orderId) throw new Error("order");
      await savePass({ ...pass, orderId: body.orderId, offerTitle: body.offerTitle ?? pass.offerTitle, createdAt: Date.now() });
      window.location.assign(`/pay/${body.orderId}`);
    } catch {
      setErr(true);
      setBusy(false);
    }
  }

  const until = view.validUntil != null ? formatValidUntil(view.validUntil, locale) : null;
  return (
    <section className="zp-sec" aria-labelledby="membership-title">
      <h2 id="membership-title">{t("title")}</h2>
      {until ? (
        <dl className="zp-kv zp-kv--split">
          <dt>{view.active ? t("validUntil") : t("expiredOn")}</dt>
          <dd>
            <span className="mr-3">{until}</span>
            <span className="mr-3 text-body-sm text-text-muted">{t("payments", { count: view.payments })}</span>
            <Status kind={view.active ? "paid" : "expired"}>{view.active ? t("active") : t("expired")}</Status>
          </dd>
        </dl>
      ) : (
        <p className="text-text-muted">{t("pending")}</p>
      )}
      {view.payments > 0 && (
      <div className="flex flex-col gap-2">
        <Button variant={view.active ? "default" : "primary"} size="lg" loading={busy} onClick={renew} className="self-start">
          {t("renew", { days: view.validityDays })}
        </Button>
        <p className="zp-measure text-body-sm text-text-muted">{t("renewHint")}</p>
        {err && (
          <p role="alert" className="text-body-sm text-danger">
            {t("renewError")}
          </p>
        )}
      </div>
      )}
    </section>
  );
}
