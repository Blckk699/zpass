"use client";
// Payer side of #40: amount, "pay my share" (a fresh address of the requester's own wallet as a ZIP-321 QR),
// and the shares list by short id, refreshed from the watch-only sync. No names anywhere.
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";
import type { ClaimedSlot, RequestView } from "@/lib/tg/requests";
import { Button, Note, Spinner, Status, type StatusKind } from "@/components/ui";
import { CoinStack } from "@/components/art";

const POLL_MS = 5000;
const noop = () => () => {};
const STATUS_KIND: Record<string, StatusKind> = { open: "expired", awaiting: "awaiting", seen: "seen", paid: "paid" };

export function RequestScreen({ initial }: { initial: RequestView }) {
  const t = useTranslations("telegram.request");
  const locale = useLocale();
  const [view, setView] = useState(initial);
  const [slot, setSlot] = useState<ClaimedSlot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"full" | "error" | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const storeKey = `zpass_tg_share_${initial.id}`;
  // The share this browser claimed before (localStorage), or the one claimed now.
  const stored = useSyncExternalStore(noop, () => window.localStorage.getItem(storeKey), () => null);
  const [claimed, setClaimed] = useState<{ idx: number; token: string } | null>(null);
  // #66: stored as {"idx":n,"token":"…"}; the token proves this browser claimed the share.
  const storedClaim = useMemo(() => {
    try {
      const v = stored ? (JSON.parse(stored) as { idx?: unknown; token?: unknown }) : null;
      return v && Number.isInteger(v.idx) && typeof v.token === "string" ? { idx: v.idx as number, token: v.token } : null;
    } catch {
      return null;
    }
  }, [stored]);
  const myClaim = claimed ?? storedClaim;
  const mine = myClaim?.idx ?? null;

  const tag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  const kzt = (n: number) => `${new Intl.NumberFormat(tag).format(n)} ₸`;
  const total = view.currency === "kzt" ? kzt(view.amountKzt!) : `${view.amountZec} ZEC`;
  const share = view.currency === "kzt" ? kzt(view.shareKzt!) : `${view.shareZec} ZEC`;

  useEffect(() => {
    if (view.paid >= view.parts) return;
    const h = setInterval(async () => {
      const r = await fetch(`/api/tg/requests/${initial.id}`, { cache: "no-store" }).catch(() => null);
      if (r?.ok) setView(await r.json());
    }, POLL_MS);
    return () => clearInterval(h);
  }, [initial.id, view.paid, view.parts]);

  useEffect(() => {
    if (!slot) return;
    QRCode.toDataURL(slot.uri, { errorCorrectionLevel: "M", margin: 0, width: 520, color: { dark: "#151514", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [slot]);

  const claim = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/tg/requests/${initial.id}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(myClaim ? { prefer: myClaim.idx, token: myClaim.token } : {}),
      });
      if (res.status === 409) return setError("full");
      if (!res.ok) return setError("error");
      const s = (await res.json()) as ClaimedSlot;
      setSlot(s);
      setClaimed({ idx: s.idx, token: s.claimToken });
      window.localStorage.setItem(storeKey, JSON.stringify({ idx: s.idx, token: s.claimToken }));
    } catch {
      setError("error");
    } finally {
      setBusy(false);
    }
  }, [initial.id, myClaim, storeKey]);

  const mySlot = mine !== null ? view.slots.find((s) => s.idx === mine) : undefined;
  const myPaid = mySlot?.status === "paid";
  const split = view.parts > 1;

  return (
    <main className="zp-container flex flex-1 flex-col gap-6 pt-6 pb-12 lg:pt-12">
      <div className="zp-split items-start">
        <section className="zp-block zp-block--accent gap-6 overflow-hidden">
          <div className="flex flex-col gap-2">
            <p className="text-label">{t("eyebrow")} · {t("from", { name: view.requester })}</p>
            {view.note && <h1 className="text-display-md text-balance break-words">{view.note}</h1>}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-label">{split ? t("share") : t("total")}</span>
            <span className={view.currency === "zec" ? "font-mono text-amount-xl" : "text-display-lg"}>{split ? share : total}</span>
            {split && (
              <span className="text-body-sm">
                {t("total")}: {total} · {t("splitAmong", { n: view.parts })}
              </span>
            )}
          </div>

          {myPaid ? (
            <Status kind="paid" className="text-title-md">{t("status.paid")}</Status>
          ) : slot ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Status kind={STATUS_KIND[mySlot?.status ?? slot.status]}>{t(`status.${mySlot?.status ?? slot.status}`)}</Status>
                <span className="font-mono text-amount">{slot.quoteZec} ZEC</span>
              </div>
              <div className="zp-qrplate self-start rounded-lg bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- data: URL QR */}
                {qr ? <img src={qr} alt="" width={240} height={240} className="block h-60 w-60" /> : <Spinner />}
              </div>
              <p className="text-body-sm">{t("scan")}</p>
              <div className="flex flex-wrap gap-2">
                <a href={slot.uri} className="zp-btn zp-btn--lg zp-btn--primary">{t("openWallet")}</a>
                <Button
                  variant="text"
                  onClick={() =>
                    navigator.clipboard.writeText(slot.uri).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }, () => {})
                  }
                >
                  {copied ? t("copied") : t("copy")}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="primary" size="lg" block loading={busy} onClick={claim} disabled={view.paid >= view.parts}>
              {split ? t("pay") : t("payOne")}
            </Button>
          )}
          {error && <Note tone="alert">{error === "full" ? t("full") : t("error")}</Note>}
          <CoinStack className="pointer-events-none absolute -right-6 -bottom-8 !w-40 opacity-90 max-lg:hidden" />
        </section>

        <section className="zp-panel">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-title-lg">{t("shares")}</h2>
            <span className="text-body-strong">{t("paidOf", { paid: view.paid, n: view.parts })}</span>
          </div>
          <div className="zp-bar" aria-hidden>
            <span style={{ width: `${Math.round((view.paid / view.parts) * 100)}%` }} />
          </div>
          <ul className="zp-list zp-list--flush">
            {view.slots.map((s) => (
              <li key={s.idx} className="flex items-center justify-between gap-4">
                <span className="flex items-baseline gap-3">
                  <span className="text-body-strong">{t("shareRow", { i: s.idx + 1 })}</span>
                  <span className="font-mono text-code text-text-muted">{s.status === "open" ? "—" : s.shortId}</span>
                  {s.idx === mine && <span className="text-label text-accent-text">{t("yours")}</span>}
                </span>
                <Status kind={STATUS_KIND[s.status]}>{t(`status.${s.status}`)}</Status>
              </li>
            ))}
          </ul>
          <Note>{t("privacy")}</Note>
          <Note>{t("nonCustodial")}</Note>
        </section>
      </div>
    </main>
  );
}
