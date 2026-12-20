"use client";
// The lock under the teaser (#43). Pay and read without leaving the page:
// 1. A pass for this item already in this browser → sign an access challenge silently and reload with the content.
// 2. Otherwise "Unlock": the pass key is made here, the order is created, and the ZIP-321 QR appears in place.
//    The order is polled; once it is paid the pass signs the challenge and the page reloads unlocked.
// The key is saved to IndexedDB before any QR is shown (same rule as startPurchase): no stored key, no payment.
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { generatePassKey, signChallenge } from "@/lib/crypto";
import { getPassesForOffer, savePass, type StoredPass } from "@/lib/pass-store";
import { Button, ButtonLink, Note, Spinner, Status } from "@/components/ui";

const POLL_MS = 4000;
/** Pending payment of this browser for an order, so a reload keeps the same QR (address and amount are public anyway). */
const pendingKey = (orderId: string) => `zpass_paywall_${orderId}`;

interface Pending {
  orderId: string;
  uri: string;
  quoteZec: string;
  expiresAt: number;
}

type State =
  | { kind: "checking" }
  | { kind: "buy"; error?: "purchase" | "storage" | "rate" }
  | { kind: "paying"; pending: Pending; status: string }
  | { kind: "unlocking" }
  | { kind: "failed"; reason: "underpaid" | "unlock"; orderId?: string };

/** Signs an access challenge with `pass`. Returns "ok" (cookie set), "not_paid", or "error". */
async function unlockWith(offerId: string, pass: StoredPass): Promise<"ok" | "not_paid" | "rate" | "error"> {
  try {
    const res = await fetch("/api/challenges", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ offerId, purpose: "access" }),
    });
    if (res.status === 429) return "rate";
    const ch = (await res.json().catch(() => ({}))) as { id?: string };
    if (!res.ok || !ch.id) return "error";
    const sig = await signChallenge(pass.secretHex, "access", ch.id, offerId);
    const r = await fetch(`/api/challenges/${ch.id}/respond`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId: pass.orderId, pubkey: pass.pubkeyHex, sig }),
    });
    if (r.status === 429) return "rate";
    const body = (await r.json().catch(() => null)) as { ok?: boolean; reason?: string } | null;
    if (body?.ok) return "ok";
    return body?.reason === "not_paid" ? "not_paid" : "error";
  } catch {
    return "error";
  }
}

function readPending(orderId: string): Pending | null {
  try {
    const raw = window.localStorage.getItem(pendingKey(orderId));
    const p = raw ? (JSON.parse(raw) as Pending) : null;
    return p && p.orderId === orderId && typeof p.uri === "string" && p.uri.startsWith("zcash:") ? p : null;
  } catch {
    return null;
  }
}

export function Paywall({ offerId, offerTitle, price }: { offerId: string; offerTitle: string; price: string }) {
  const t = useTranslations("paywall");
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "checking" });
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const passRef = useRef<StoredPass | null>(null);

  const unlock = useCallback(
    async (pass: StoredPass) => {
      setState({ kind: "unlocking" });
      const r = await unlockWith(offerId, pass);
      if (r === "ok") {
        window.localStorage.removeItem(pendingKey(pass.orderId));
        router.refresh();
        return;
      }
      setState(r === "rate" ? { kind: "buy", error: "rate" } : { kind: "failed", reason: "unlock", orderId: pass.orderId });
    },
    [offerId, router],
  );

  // 1. A pass in this browser: open silently; an unpaid one with a pending QR resumes the payment.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const passes = await getPassesForOffer(offerId).catch(() => [] as StoredPass[]);
      const newest = [...passes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
      for (const pass of newest) {
        const r = await unlockWith(offerId, pass);
        if (r === "ok") {
          window.localStorage.removeItem(pendingKey(pass.orderId));
          router.refresh();
          return;
        }
        if (r === "rate") return setState({ kind: "buy", error: "rate" });
        const pending = r === "not_paid" ? readPending(pass.orderId) : null;
        if (pending && pending.expiresAt > Date.now()) {
          passRef.current = pass;
          return setState({ kind: "paying", pending, status: "awaiting" });
        }
      }
      setState({ kind: "buy" });
    })();
  }, [offerId, router]);

  // 2. Paying: poll the order; paid → unlock in place.
  const orderId = state.kind === "paying" ? state.pending.orderId : null;
  useEffect(() => {
    if (!orderId) return;
    let stop = false;
    const tick = async () => {
      const r = await fetch(`/api/orders/${orderId}`, { cache: "no-store" }).catch(() => null);
      if (stop || !r?.ok) return;
      const o = (await r.json()) as { status: string };
      if (o.status === "paid" && passRef.current) {
        stop = true;
        void unlock(passRef.current);
      } else if (o.status === "underpaid") {
        stop = true;
        setState({ kind: "failed", reason: "underpaid", orderId });
      } else {
        setState((s) => (s.kind === "paying" && s.status !== o.status ? { ...s, status: o.status } : s));
      }
    };
    const h = setInterval(tick, POLL_MS);
    return () => {
      stop = true;
      clearInterval(h);
    };
  }, [orderId, unlock]);

  // The held price runs out at expiresAt; a timer flips the flag (no clock reads during render).
  const expiresAt = state.kind === "paying" ? state.pending.expiresAt : null;
  const [expiredAt, setExpiredAt] = useState<number | null>(null);
  useEffect(() => {
    if (expiresAt == null) return;
    const h = setTimeout(() => setExpiredAt(expiresAt), Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(h);
  }, [expiresAt]);

  const uri = state.kind === "paying" ? state.pending.uri : null;
  useEffect(() => {
    if (!uri) return;
    QRCode.toDataURL(uri, { errorCorrectionLevel: "M", margin: 0, width: 480, color: { dark: "#151514", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [uri]);

  const buy = async () => {
    setBusy(true);
    try {
      const key = await generatePassKey();
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId, pubkey: key.pubkeyHex }),
      }).catch(() => null);
      const body = (await res?.json().catch(() => ({}))) as Partial<Pending> & { orderId?: string };
      if (!res?.ok || !body.orderId || !body.uri || !body.quoteZec || !body.expiresAt) {
        setState({ kind: "buy", error: res?.status === 429 ? "rate" : "purchase" });
        return;
      }
      const pass: StoredPass = {
        orderId: body.orderId,
        offerId,
        offerTitle,
        secretHex: key.secretHex,
        pubkeyHex: key.pubkeyHex,
        createdAt: Date.now(),
      };
      try {
        await savePass(pass);
      } catch {
        setState({ kind: "buy", error: "storage" });
        return;
      }
      const pending: Pending = { orderId: body.orderId, uri: body.uri, quoteZec: body.quoteZec, expiresAt: body.expiresAt };
      try {
        window.localStorage.setItem(pendingKey(pending.orderId), JSON.stringify(pending));
      } catch {
        // Only convenience for reloads; the pass itself is in IndexedDB.
      }
      passRef.current = pass;
      setState({ kind: "paying", pending, status: "awaiting" });
    } finally {
      setBusy(false);
    }
  };

  if (state.kind === "checking" || state.kind === "unlocking") {
    return (
      <div className="flex items-center gap-3 text-text-muted" role="status">
        <Spinner />
        <span>{t(state.kind === "checking" ? "checking" : "unlocking")}</span>
      </div>
    );
  }

  if (state.kind === "failed") {
    return (
      <div className="flex flex-col gap-4">
        <Note tone="alert">{t(state.reason === "underpaid" ? "underpaid" : "unlockError")}</Note>
        <div className="flex flex-wrap gap-3">
          {state.orderId && <ButtonLink href={`/pay/${state.orderId}`} variant="primary">{t("toPayment")}</ButtonLink>}
          <Button variant="text" onClick={() => router.refresh()}>{t("retry")}</Button>
        </div>
      </div>
    );
  }

  if (state.kind === "paying") {
    const { pending, status } = state;
    const expired = expiredAt === pending.expiresAt && status === "awaiting";
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Status kind={status === "seen" ? "seen" : "awaiting"}>{t(status === "seen" ? "seen" : "awaiting")}</Status>
          <span className="font-mono text-amount">{pending.quoteZec} ZEC</span>
          <span className="text-text-muted">≈ {price}</span>
        </div>
        {status === "seen" ? (
          <p className="flex items-center gap-3 text-text-muted" role="status">
            <Spinner />
            <span>{t("seenNote")}</span>
          </p>
        ) : (
          <>
            <div className="zp-qrplate self-start">
              {/* eslint-disable-next-line @next/next/no-img-element -- data: URL QR */}
              {qr ? <img src={qr} alt={t("qrAlt")} width={220} height={220} className="block h-55 w-55" /> : <Spinner />}
            </div>
            <p className="text-body-sm text-text-muted">{t("scan")}</p>
            <div className="flex flex-wrap gap-2">
              <a href={pending.uri} className="zp-btn zp-btn--lg zp-btn--primary">{t("openWallet")}</a>
              <Button
                variant="text"
                onClick={() =>
                  navigator.clipboard.writeText(pending.uri).then(
                    () => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    },
                    () => {},
                  )
                }
              >
                {copied ? t("copied") : t("copy")}
              </Button>
            </div>
          </>
        )}
        {expired ? (
          <div className="flex flex-col gap-2">
            <Note tone="alert">{t("expired")}</Note>
            <Button variant="text" className="self-start" loading={busy} onClick={buy}>{t("newQuote")}</Button>
          </div>
        ) : status !== "seen" ? (
          <Note>{t("payingNote")}</Note>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Button variant="primary" size="lg" block loading={busy} onClick={buy}>
        {t("unlock", { price })}
      </Button>
      {state.error && <Note tone="alert">{t(`error.${state.error}`)}</Note>}
      <Note>{t("privacy")}</Note>
    </div>
  );
}
