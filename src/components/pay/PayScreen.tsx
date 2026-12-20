"use client";
// /pay/<orderId> (README "PaymentStepper", "QrPayment", top changes #2 and #5): the status is the page title
// (<h1 role="status">), three 2 px segments under it, then the state body. Awaiting: the amount in mono, the QR on
// the page, one ink "Open in wallet" and a quiet copy link. Paid: the pass block and the backup link section,
// whose copy button is the screen's only primary; "Open my pass" unlocks after a copy or the checkbox.
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";
import type { OrderPublic, PayView } from "@/lib/orders";
import { buildZip321, parseZip321 } from "@/lib/protocol";
import { getPass, type StoredPass } from "@/lib/pass-store";
import { Button, ButtonLink, Checkbox, Note, Toast, cx } from "@/components/ui";
import { formatKzt } from "@/components/shell/format";
import { BackupLinkBox } from "@/components/pass/BackupLinkBox";
import { PassCard } from "@/components/pass/PassCard";
import { StatusBadge } from "@/components/pass/StatusBadge";
import { useFlash } from "@/components/pass/useFlash";
import { groupDigits, zec8 } from "@/components/pass/meta";
import { startPurchase } from "./startPurchase";
import { GiftAwaitingNote, GiftPayPanel } from "@/app/gift/_components/GiftPayPanel";
import { PayVignette, QrFrame } from "@/components/art/pages";

const POLL_MS = 2000;

type Phase = "awaiting" | "seen" | "paid" | "underpaid" | "expired";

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

/** "utest1qv5k8m3zr0x9c7w2h4n6…d2s4a6": long addresses keep both ends. */
function shortAddress(a: string, head = 18) {
  return a.length > head + 10 ? `${a.slice(0, head)}…${a.slice(-6)}` : a;
}

function useQr(uri: string) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(uri, { errorCorrectionLevel: "M", margin: 0, width: 560, color: { dark: "#151514", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [uri]);
  return qr;
}

/** README "PaymentStepper": three segments and three words; the current one pulses. */
function Steps({ phase }: { phase: Phase }) {
  const t = useTranslations("pay");
  const cls: Record<Phase, [string, string, string]> = {
    awaiting: ["is-current", "", ""],
    seen: ["is-done", "is-current", ""],
    paid: ["is-done", "is-done", "is-paid"],
    underpaid: ["is-done", "is-done", "is-warn"],
    expired: ["", "", ""],
  };
  const current = phase === "awaiting" ? 0 : phase === "seen" ? 1 : phase === "expired" ? -1 : 2;
  const words = [t("steps.awaiting"), t("steps.seen"), phase === "underpaid" ? t("heading.underpaid") : t("steps.paid")];
  return (
    <ol className="zp-steps" aria-label={t("steps.label")}>
      {words.map((w, i) => (
        <li key={i} className={cls[phase][i] || undefined} aria-current={i === current ? "step" : undefined}>
          {w}
        </li>
      ))}
    </ol>
  );
}

/** A text button that copies and says so for 2 s (plus the caller's toast). */
function CopyText({ text, label, done, onCopied }: { text: string; label: string; done: string; onCopied?: () => void }) {
  const [copied, flash] = useFlash<boolean>(2000);
  return (
    <Button
      variant="text"
      size="sm"
      onClick={() =>
        navigator.clipboard
          .writeText(text)
          .then(() => {
            flash(true);
            onCopied?.();
          })
          .catch(() => {})
      }
    >
      {copied ? done : label}
    </Button>
  );
}

export function PayScreen({ initial, when }: { initial: PayView; when?: string | null }) {
  const t = useTranslations("pay");
  const tc = useTranslations("common.system");
  const locale = useLocale();
  const [order, setOrder] = useState<OrderPublic>(initial);
  const [pass, setPass] = useState<StoredPass | null | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState(false);
  const [toast, flashToast] = useFlash<string>(4000);
  const [uriCopied, flashUriCopied] = useFlash<boolean>(2000);
  const now = useNow();
  const qr = useQr(initial.uri);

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
  const phase: Phase = order.status === "awaiting" && left !== null && left <= 0 ? "expired" : order.status;
  const kicker = `${initial.offerTitle} · ${formatKzt(order.amountKzt, locale)}`;
  const req = useMemo(() => {
    try {
      return parseZip321(initial.uri);
    } catch {
      return null;
    }
  }, [initial.uri]);
  const missingZat = Math.max(0, order.quoteZat - order.receivedZat);
  const restUri = useMemo(() => {
    if (!req || missingZat <= 0) return initial.uri;
    try {
      return buildZip321({ ...req, amountZat: BigInt(missingZat) });
    } catch {
      return initial.uri;
    }
  }, [req, missingZat, initial.uri]);

  async function renew() {
    setRenewing(true);
    setRenewError(false);
    try {
      await startPurchase(order.offerId, initial.offerType === "fundraiser" ? order.amountKzt : undefined, {
        offerTitle: initial.offerTitle,
      });
    } catch {
      setRenewError(true);
      setRenewing(false);
    }
  }

  function copyUri() {
    navigator.clipboard
      .writeText(initial.uri)
      .then(() => {
        flashUriCopied(true);
        flashToast(tc("requestCopied"));
      })
      .catch(() => {});
  }

  const heading = (
    <div className="flex flex-col gap-6">
      <PayVignette
        key={phase}
        phase={phase}
        title={initial.offerTitle}
        amount={`${zec8(initial.quoteZat)} ZEC`}
        status={phase === "underpaid" || phase === "expired" ? t(`heading.${phase}`) : t(`steps.${phase}`)}
        sub={
          phase === "paid"
            ? order.blockHeight != null ? `# ${groupDigits(order.blockHeight)}` : undefined
            : phase === "underpaid"
              ? `−${zec8(missingZat)} ZEC`
              : phase === "awaiting" && left !== null
                ? mmss(left)
                : phase === "expired" ? "0:00" : `${zec8(order.receivedZat)} ZEC`
        }
        fp={order.fingerprint}
        progress={order.receivedZat / Math.max(1, order.quoteZat)}
      />
      <div className="flex flex-col gap-2">
        <p className="text-body-sm text-text-muted break-words">{kicker}</p>
        <h1 className="text-display-md text-balance" role="status">
          {t(`heading.${phase}`)}
        </h1>
        {phase === "paid" ? (
          order.blockHeight != null && (
            <p className="font-mono text-text-muted">
              {t("paidLine", { height: groupDigits(order.blockHeight), zec: zec8(order.receivedZat) })}
            </p>
          )
        ) : (
          <p className="zp-measure text-text-muted">{t(`lead.${phase}`)}</p>
        )}
      </div>
      <Steps phase={phase} />
    </div>
  );

  const memoNote = (
    <>
      <Note>{t("memoNote")}</Note>
      {pass?.gift && <GiftAwaitingNote />}
    </>
  );
  const passMissing = pass === null && <Note>{t("passMissing")}</Note>;
  const memoMismatch = order.memoPubkeyMatch === false && <Note>{t("memoMismatch")}</Note>;

  const qrImg = (size: "lg" | "sm") =>
    qr ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={qr}
        alt={t("qrAlt", { zec: zec8(initial.quoteZat) })}
        width={size === "lg" ? 232 : 160}
        height={size === "lg" ? 232 : 160}
        className={cx("block", size === "lg" ? "size-[232px] lg:size-[280px]" : "size-40")}
      />
    ) : (
      <div className={cx("zp-skel", size === "lg" ? "size-[232px] lg:size-[280px]" : "size-40")} aria-hidden />
    );

  // Awaiting and expired: the QR column (right on desktop, under the title on phones).
  if (phase === "awaiting" || phase === "expired") {
    const expired = phase === "expired";
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-12">
        <div className="zp-cols">
          <div className="flex min-w-0 flex-col gap-8 lg:col-span-5">
            {heading}
            {expired && (
              <div className="flex flex-col gap-2">
                <Button variant="primary" size="lg" block loading={renewing} onClick={renew}>
                  {t("newPrice")}
                </Button>
                {renewError && <Note tone="alert">{t("newPriceError")}</Note>}
              </div>
            )}
            <dl className="zp-kv hidden lg:grid">
              <dt>{t("price")}</dt>
              <dd>{formatKzt(order.amountKzt, locale)}</dd>
              <dt>{t("rate")}</dt>
              <dd>1 ZEC ≈ {formatKzt(Math.round(initial.rateKzt), locale)}</dd>
              {req && (
                <>
                  <dt>{t("address")}</dt>
                  <dd className="font-mono" title={req.address}>{shortAddress(req.address, 12)}</dd>
                </>
              )}
            </dl>
            <div className="hidden flex-col gap-2 lg:flex">
              {memoNote}
              {passMissing}
            </div>
          </div>

          <div className="zp-panel zp-panel--side min-w-0 lg:col-span-5 lg:col-start-8">
            <section className="flex flex-col gap-4" aria-label={t("sendExactly")}>
              <div className="flex flex-col">
                <span className="text-label text-text-muted">{t("sendExactly")}</span>
                <span className={cx("font-mono text-amount-xl break-all", expired && "text-text-muted")}>
                  {zec8(initial.quoteZat)} ZEC
                </span>
              </div>
              <div className="py-2">
                <QrFrame live={!expired}>
                  <div className="zp-qrplate zp-qrplate--bare">{qrImg(expired ? "sm" : "lg")}</div>
                </QrFrame>
              </div>
              {!expired && left !== null && (
                <p className="text-body-sm text-text-muted">
                  {t.rich("holdsFor", {
                    time: mmss(left),
                    t: (c) => <span className="font-mono text-text">{c}</span>,
                  })}
                </p>
              )}
            </section>
            {expired ? (
              <div className="flex flex-wrap items-center gap-x-6">
                <ButtonLink href={initial.uri} variant="text">{t("payOld")}</ButtonLink>
                <Button variant="text" onClick={copyUri}>{uriCopied ? t("copied") : t("copyUri")}</Button>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <ButtonLink href={initial.uri} variant="primary" size="lg" block>
                  {t("openWallet")}
                </ButtonLink>
                <Button variant="text" block onClick={copyUri}>
                  {uriCopied ? t("copied") : t("copyUri")}
                </Button>
              </div>
            )}
            <div className="flex flex-col gap-2 lg:hidden">
              {memoNote}
              {passMissing}
            </div>
          </div>
        </div>
        {toast && <Toast>{toast}</Toast>}
      </main>
    );
  }

  return (
    <main className="zp-container pt-6 pb-16 lg:pt-12">
      <div className="zp-cols">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-6 lg:col-start-4">
          {heading}

          {phase === "seen" && (
            <>
              <PassCard type={initial.offerType} title={initial.offerTitle} when={when} ghostLabel={t("passLabel")} />
              <div className="-mt-4 flex flex-col gap-2">
                <Note>{t("passSoon")}</Note>
                {memoMismatch}
                {passMissing}
              </div>
            </>
          )}

          {phase === "underpaid" && (
            <>
              <div className="flex flex-col gap-4">
                <dl className="zp-kv zp-kv--split">
                  <dt>{t("price")}</dt>
                  <dd className="font-mono">{zec8(order.quoteZat)} ZEC</dd>
                  <dt>{t("received")}</dt>
                  <dd className="font-mono">{zec8(order.receivedZat)} ZEC</dd>
                  <dt className="text-warning">
                    <strong className="font-semibold">{t("missing")}</strong>
                  </dt>
                  <dd className="font-mono text-warning">
                    <strong className="font-medium">{zec8(missingZat)} ZEC</strong>
                  </dd>
                </dl>
                <div
                  className="zp-bar"
                  role="img"
                  aria-label={`${Math.round((order.receivedZat / Math.max(1, order.quoteZat)) * 100)}%`}
                >
                  <span
                    className="is-warning"
                    style={{ width: `${Math.min(100, (order.receivedZat / Math.max(1, order.quoteZat)) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-4">
                <p className="zp-measure">{t("underpaidBody")}</p>
                {req && (
                  <div className="zp-copyrow">
                    <span className="zp-copyrow__text" title={req.address}>{shortAddress(req.address)}</span>
                    <CopyText
                      text={req.address}
                      label={t("copy")}
                      done={t("copied")}
                      onCopied={() => flashToast(t("copied"))}
                    />
                  </div>
                )}
                <ButtonLink href={restUri} variant="primary" size="lg" block>
                  {t("openWalletRest", { zec: zec8(missingZat) })}
                </ButtonLink>
              </div>
              <div className="flex flex-col gap-2">
                <Note>{t("underpaidNote")}</Note>
                {memoMismatch}
                {passMissing}
              </div>
            </>
          )}

          {phase === "paid" && (
            <>
              <PassCard
                type={initial.offerType}
                title={initial.offerTitle}
                when={when}
                fingerprint={order.fingerprint}
                own={!!pass}
                status={<StatusBadge status="paid" donation={initial.offerType === "fundraiser"} />}
              />
              {memoMismatch}
              {pass === undefined ? null : pass?.gift ? (
                <GiftPayPanel orderId={initial.id} />
              ) : pass ? (
                <>
                  <BackupLinkBox pass={pass} primary onCopied={() => setLinkCopied(true)} />
                  <div className="flex flex-col gap-4">
                    <Checkbox checked={saved} onChange={(e) => setSaved(e.target.checked)}>
                      {t("saved")}
                    </Checkbox>
                    {saved || linkCopied ? (
                      <ButtonLink href={`/p/${initial.id}`} size="lg" block>
                        {t("openPass")}
                      </ButtonLink>
                    ) : (
                      <Button size="lg" block disabled>
                        {t("openPass")}
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-4">
                  <Note>{t("passMissing")}</Note>
                  <ButtonLink href={`/p/${initial.id}`} variant="primary" size="lg" block>
                    {t("openPass")}
                  </ButtonLink>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {toast && <Toast>{toast}</Toast>}
    </main>
  );
}
