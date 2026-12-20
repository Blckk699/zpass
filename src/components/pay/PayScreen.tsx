"use client";
// /pay/<orderId>: two columns on desktop (header, steps and details left; the request or the pass right) so every
// state fits one 1440x900 screen; stacked on phones. Awaiting on phones leads with "Open in wallet" (the zcash:
// ZIP-321 link, so the OS opens a wallet or offers a chooser), copyable amount/address/memo, the QR folded away.
// Paid: the pass and the backup link; "Open my pass" unlocks after a copy or the checkbox.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";
import type { OrderPublic, PayView } from "@/lib/orders";
import { buildZip321, parseZip321 } from "@/lib/protocol";
import { getPass, type StoredPass } from "@/lib/pass-store";
import { Button, ButtonLink, Checkbox, Icon, Note, Toast, cx } from "@/components/ui";
import { formatKzt } from "@/components/shell/format";
import { BackupLinkBox } from "@/components/pass/BackupLinkBox";
import { PassCard } from "@/components/pass/PassCard";
import { StatusBadge } from "@/components/pass/StatusBadge";
import { useFlash } from "@/components/pass/useFlash";
import { groupDigits, zec8 } from "@/components/pass/meta";
import { startPurchase } from "./startPurchase";
import "./pay.css";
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
        className="max-lg:hidden"
      />
      <div className="zp-buy__head">
        <p className="text-body-sm text-text-muted break-words">{kicker}</p>
        <h1 key={phase} className="text-display-md text-balance" role="status" aria-live="polite">
          {t(`heading.${phase}`)}
        </h1>
        {phase === "paid" ? (
          order.blockHeight != null && (
            <p className="font-mono text-body-sm text-text-muted">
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
        className={cx("block", size === "lg" ? "size-[232px] lg:size-[248px]" : "size-40")}
      />
    ) : (
      <div className={cx("zp-skel", size === "lg" ? "size-[232px] lg:size-[248px]" : "size-40")} aria-hidden />
    );

  /** Address, amount and memo, each with its own copy button: paying by hand without the QR. */
  const fields = req && (
    <div className="flex flex-col gap-2">
      <h2 className="text-label text-text-muted">{t("details")}</h2>
      <div className="zp-fields">
        <CopyField label={t("amountLabel")} value={`${zec8(phase === "underpaid" ? missingZat : initial.quoteZat)}`} shown={`${zec8(phase === "underpaid" ? missingZat : initial.quoteZat)} ZEC`} />
        <CopyField label={t("address")} value={req.address} shown={shortAddress(req.address, 14)} />
        {req.memo && (
          <CopyField
            label={<>{t("memoLabel")} · <em>{t("memoRequired")}</em></>}
            value={req.memo}
            shown={req.memo.length > 30 ? `${req.memo.slice(0, 22)}…${req.memo.slice(-6)}` : req.memo}
          />
        )}
      </div>
    </div>
  );

  const nextSteps = (
            <section className="flex flex-col gap-3" aria-label={t("next.title")}>
              <h2 className="text-title-sm">{t("next.title")}</h2>
              <ol className="zp-next">
                <li>{t("next.save")}</li>
                <li>{t("next.open")}</li>
                {initial.offerType === "event" && <li>{t("next.door")}</li>}
              </ol>
              {memoMismatch}
            </section>
  );

  // Awaiting and expired: header and details on the left, the request (QR on desktop, wallet button on phones) right.
  if (phase === "awaiting" || phase === "expired") {
    const expired = phase === "expired";
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-10">
        <div className="zp-buy">
          <div className="zp-buy__main">
            {heading}
            {expired && (
              <div className="flex flex-col gap-2">
                <Button variant="primary" size="lg" block loading={renewing} onClick={renew}>
                  {t("newPrice")}
                </Button>
                {renewError && <Note tone="alert">{t("newPriceError")}</Note>}
              </div>
            )}
            <div className="hidden flex-col gap-4 lg:flex">
              {!expired && fields}
              <div className="flex flex-col gap-2">
                {memoNote}
                {passMissing}
              </div>
            </div>
          </div>

          <div className="zp-buy__side">
            <section className="zp-panel zp-panel--side gap-5" aria-label={t("sendExactly")}>
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <div className="flex flex-col">
                  <span className="text-label text-text-muted">{t("sendExactly")}</span>
                  <span className={cx("font-mono text-amount-xl break-all", expired && "text-text-muted line-through decoration-1")}>
                    {zec8(initial.quoteZat)} ZEC
                  </span>
                  <span className="text-body-sm text-text-muted">
                    ≈ {formatKzt(order.amountKzt, locale)} · 1 ZEC ≈ {formatKzt(Math.round(initial.rateKzt), locale)}
                  </span>
                </div>
                {!expired && left !== null && (
                  <p className="text-body-sm text-text-muted">
                    {t.rich("holdsFor", {
                      time: mmss(left),
                      t: (c) => <span className="font-mono text-text">{c}</span>,
                    })}
                  </p>
                )}
              </div>

              {expired ? (
                <>
                  <div className="flex justify-center py-1">
                    <QrFrame live={false}>
                      <div className="zp-qrplate zp-qrplate--bare opacity-50 grayscale">{qrImg("sm")}</div>
                    </QrFrame>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-6">
                    <ButtonLink href={initial.uri} variant="text">{t("payOld")}</ButtonLink>
                    <Button variant="text" onClick={copyUri}>{uriCopied ? t("copied") : t("copyUri")}</Button>
                  </div>
                </>
              ) : (
                <>
                  {/* Desktop: the QR is the primary path, the wallet link second. */}
                  <div className="hidden flex-col items-center gap-4 py-1 lg:flex">
                    <QrFrame live>
                      <div className="zp-qrplate zp-qrplate--bare">{qrImg("lg")}</div>
                    </QrFrame>
                    <p className="text-body-sm text-text-muted">{t("scanHint")}</p>
                  </div>
                  <div className="hidden flex-wrap items-center justify-center gap-x-6 lg:flex">
                    <ButtonLink href={initial.uri} variant="default">{t("openWallet")}</ButtonLink>
                    <Button variant="text" onClick={copyUri}>{uriCopied ? t("copied") : t("copyUri")}</Button>
                  </div>
                  {/* Phones: open the wallet app directly (the OS offers a chooser); the QR folds away. */}
                  <div className="flex flex-col gap-3 lg:hidden">
                    <ButtonLink href={initial.uri} variant="primary" size="lg" block>
                      {t("openWallet")}
                    </ButtonLink>
                    <p className="text-body-sm text-text-muted">{t("openWalletPhone")} {t("walletHint")}</p>
                    {fields}
                    <details className="zp-qrfold">
                      <summary>
                        {t("showQr")}
                        <Icon name="chevron-down" size="sm" />
                      </summary>
                      <div className="zp-qrfold__body">
                        <QrFrame live>
                          <div className="zp-qrplate zp-qrplate--bare">{qrImg("lg")}</div>
                        </QrFrame>
                      </div>
                    </details>
                  </div>
                  <p className="hidden text-body-sm text-text-muted lg:block">{t("walletHint")}</p>
                </>
              )}
            </section>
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
    <main className="zp-container pt-6 pb-16 lg:pt-10">
      <div className="zp-buy">
        <div className="zp-buy__main">
          {heading}
          {phase === "seen" && (
            <div className="flex flex-col gap-2">
              <Note>{t("passSoon")}</Note>
              {memoMismatch}
              {passMissing}
            </div>
          )}
          {phase === "underpaid" && (
            <div className="flex flex-col gap-2">
              <Note>{t("underpaidNote")}</Note>
              {memoMismatch}
              {passMissing}
            </div>
          )}
          {phase === "paid" && !pass?.gift && <div className="hidden lg:block">{nextSteps}</div>}
        </div>

        <div className="zp-buy__side">
          {phase === "seen" && (
            <>
              <PassCard type={initial.offerType} title={initial.offerTitle} when={when} ghostLabel={t("passLabel")} />
              <p className="text-body-sm text-text-muted">{t("seenNext")}</p>
            </>
          )}

          {phase === "underpaid" && (
            <section className="zp-panel zp-panel--side gap-5">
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
              <p className="zp-measure">{t("underpaidBody")}</p>
              <ButtonLink href={restUri} variant="primary" size="lg" block>
                {t("openWalletRest", { zec: zec8(missingZat) })}
              </ButtonLink>
              {fields}
            </section>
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
              {pass === undefined ? (
                <div className="zp-skel h-40" aria-hidden />
              ) : pass?.gift ? (
                <GiftPayPanel orderId={initial.id} />
              ) : pass ? (
                <>
                  <BackupLinkBox pass={pass} primary onCopied={() => setLinkCopied(true)} />
                  <div className="flex flex-col gap-3">
                    <Checkbox checked={saved} onChange={(e) => setSaved(e.target.checked)}>
                      {t("saved")}
                    </Checkbox>
                    {saved || linkCopied ? (
                      <ButtonLink href={`/p/${initial.id}`} variant="ink" size="lg" block>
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
              {!pass?.gift && <div className="lg:hidden">{nextSteps}</div>}
            </>
          )}
        </div>
      </div>
      {toast && <Toast>{toast}</Toast>}
    </main>
  );
}

/** One copyable field: label, mono value, a pill copy button that turns green with a tick for 2 s. */
function CopyField({ label, value, shown }: { label: ReactNode; value: string; shown: string }) {
  const t = useTranslations("pay");
  const [copied, flash] = useFlash<boolean>(2000);
  return (
    <div className="zp-field-row">
      <div className="zp-field-row__text">
        <span className="zp-field-row__label">{label}</span>
        <span className="zp-field-row__value" title={value}>{shown}</span>
      </div>
      <button
        type="button"
        className={cx("zp-copybtn", copied && "is-done")}
        onClick={() => navigator.clipboard.writeText(value).then(() => flash(true)).catch(() => {})}
      >
        <Icon name={copied ? "check" : "copy"} size="sm" />
        <span aria-live="polite">{copied ? t("copiedField") : t("copyField")}</span>
      </button>
    </div>
  );
}
