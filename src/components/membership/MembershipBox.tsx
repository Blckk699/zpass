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
  // v3: an active membership is the gold block (the thing you hold), an expired one the ink block with a gold Renew.
  return (
    <section
      className={`zp-block ${view.active || !until ? "zp-block--accent" : "zp-block--ink"} gap-5`}
      aria-labelledby="membership-title"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="membership-title" className="text-label">{t("title")}</h2>
        {until && <Status kind={view.active ? "paid" : "expired"}>{view.active ? t("active") : t("expired")}</Status>}
      </div>
      {until ? (
        <div className="flex flex-col gap-1">
          <p className="text-body-sm text-text-muted">{view.active ? t("validUntil") : t("expiredOn")}</p>
          <p className="text-display-md">{until}</p>
          <p className="text-body-sm text-text-muted">{t("payments", { count: view.payments })}</p>
        </div>
      ) : (
        <p className="text-body">{t("pending")}</p>
      )}
      {view.payments > 0 && (
        <div className="flex flex-col gap-2">
          <Button variant="primary" size="lg" loading={busy} onClick={renew} className="self-start">
            {t("renew", { days: view.validityDays })}
          </Button>
          <p className="text-body-sm text-text-muted">{t("renewHint")}</p>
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
