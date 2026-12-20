"use client";
// /gift/<orderId>/send (#42): the giver writes an optional greeting, copies or shares the claim link, then removes
// the pass from this browser. The greeting goes into the link's fragment only: ZPass never receives or stores it.
import { GiftVignette } from "@/components/art/pages";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { GREETING_MAX, cleanGreeting, giftLink } from "@/lib/gift-link";
import { deletePass, getPass, type StoredPass } from "@/lib/pass-store";
import { Button, ButtonLink, Field, Note, Textarea, Toast } from "@/components/ui";
import { useFlash } from "@/components/pass/useFlash";
import type { PassMeta } from "@/components/pass/meta";
import { GiftCard } from "./GiftCard";

type State = "loading" | "missing" | "ready" | "removed";

export function GiftComposer({ orderId, meta }: { orderId: string; meta: PassMeta | null }) {
  const t = useTranslations("gift.send");
  const [state, setState] = useState<State>("loading");
  const [pass, setPass] = useState<StoredPass | null>(null);
  const [paid, setPaid] = useState<boolean | null>(null);
  const [greeting, setGreeting] = useState("");
  const [sentLink, setSentLink] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [toast, flashToast] = useFlash<string>(4000);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    getPass(orderId)
      .then((p) => {
        setCanShare(typeof navigator.share === "function");
        setPass(p ?? null);
        setState(p ? "ready" : "missing");
      })
      .catch(() => setState("missing"));
  }, [orderId]);

  // Payment status: only the order id goes to the server.
  useEffect(() => {
    if (state !== "ready" || paid) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const r = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" });
        if (r.ok && alive) {
          const d = (await r.json()) as { status?: string };
          setPaid(d.status === "paid");
          if (d.status === "paid") return;
        }
      } catch {
        /* offline: try again */
      }
      if (alive) timer = setTimeout(tick, 4000);
    };
    tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [orderId, state, paid]);

  const link = useMemo(
    () => (pass && typeof window !== "undefined" ? giftLink(window.location.origin, pass, greeting) : ""),
    [pass, greeting],
  );
  const used = Array.from(cleanGreeting(greeting)).length;
  const sent = sentLink !== null && sentLink === link;
  const title = meta?.title ?? pass?.offerTitle ?? t("untitled");

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setSentLink(link);
      flashToast(t("copiedToast"));
    } catch {
      // Clipboard blocked: reveal the link for a manual copy and let the hand-over step go on.
      setShown(true);
      setSentLink(link);
    }
  }

  async function share() {
    try {
      await navigator.share({ title: t("shareTitle"), text: t("shareText"), url: link });
      setSentLink(link);
    } catch {
      /* dismissed */
    }
  }

  async function remove() {
    try {
      await deletePass(orderId);
      setState("removed");
    } catch {
      flashToast(t("removeError"));
    }
  }

  if (state === "loading") {
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-12">
        <p className="zp-center text-text-muted" role="status">{t("loading")}</p>
      </main>
    );
  }

  if (state === "missing") {
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-12">
        <div className="zp-center zp-panel">
          <h1 className="text-display-md text-balance">{t("missing.title")}</h1>
          <p className="zp-measure text-text-muted">{t("missing.body")}</p>
          <Link href="/my" className="self-start underline decoration-1 underline-offset-[3px]">{t("toMy")}</Link>
        </div>
      </main>
    );
  }

  if (state === "removed") {
    return (
      <main className="zp-container pt-6 pb-16 lg:pt-12">
        <div className="zp-split">
          <GiftCard type={meta?.type} title={title} when={meta?.when} greeting={cleanGreeting(greeting)} />
          <div className="zp-panel justify-center">
            <h1 className="text-display-md text-balance lg:text-display-lg" role="status">{t("removed.title")}</h1>
            <p className="zp-measure text-body-lg text-text-muted">{t("removed.body")}</p>
            <ButtonLink href="/my" size="lg" block>{t("toMy")}</ButtonLink>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="zp-container pt-6 pb-16 lg:pt-12">
      <div className="zp-split lg:items-start">
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-8">
          <GiftCard
            type={meta?.type}
            title={title}
            when={meta?.when}
            greeting={cleanGreeting(greeting)}
            placeholder={t("greetingPlaceholder")}
          />
          <p className="px-2 text-body-sm text-text-muted">{t("previewNote")}</p>
        </div>

        <div className="zp-panel gap-10">
          <div className="flex flex-col gap-3">
            <GiftVignette className="mb-2" title={title} label="/gift/····" />
            <h1 className="text-display-md text-balance lg:text-display-lg">{t("title")}</h1>
            <p className="zp-measure text-body-lg text-text-muted">{t("lead")}</p>
          </div>

          {paid === false && <Note tone="alert">{t("notPaid")}</Note>}

          <Field label={t("greetingLabel")} hint={t("greetingHint", { used, max: GREETING_MAX })}>
            {(p) => (
              <Textarea
                {...p}
                value={greeting}
                maxLength={GREETING_MAX * 2}
                rows={3}
                placeholder={t("greetingPlaceholder")}
                onChange={(e) => setGreeting(e.target.value)}
              />
            )}
          </Field>

          <section className="zp-sec" aria-labelledby="claim-title">
            <h2 id="claim-title">{t("link.title")}</h2>
            <p className="zp-measure">{t("link.body")}</p>
            <div className="zp-copyrow">
              {shown ? (
                <span className="zp-copyrow__text select-all" style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>
                  {link}
                </span>
              ) : (
                <span className="zp-copyrow__text">{`${window.location.host}/gift/${orderId.slice(0, 8)}#k=••••••••`}</span>
              )}
              <Button variant="text" size="sm" onClick={() => setShown((s) => !s)} aria-pressed={shown}>
                {shown ? t("link.hide") : t("link.show")}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Button variant="primary" size="lg" className="flex-1" onClick={copy}>
                {sent ? t("link.copied") : t("link.copy")}
              </Button>
              {canShare && <Button variant="text" onClick={share}>{t("link.share")}</Button>}
            </div>
            {sentLink !== null && !sent && <Note tone="alert">{t("link.changed")}</Note>}
            <Note>{t("link.warning")}</Note>
          </section>

          <section className="zp-sec" aria-labelledby="handover-title">
            <h2 id="handover-title">{t("handover.title")}</h2>
            <p className="zp-measure">{t("handover.body")}</p>
            {confirming ? (
              <div className="flex flex-col gap-3">
                <Note tone="alert">{t("handover.confirm")}</Note>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <Button variant="ink" size="lg" className="flex-1" onClick={remove}>{t("handover.yes")}</Button>
                  <Button variant="text" onClick={() => setConfirming(false)}>{t("handover.no")}</Button>
                </div>
              </div>
            ) : (
              <Button size="lg" block disabled={!sent} onClick={() => setConfirming(true)}>
                {t("handover.remove")}
              </Button>
            )}
            {!sent && <Note>{t("handover.copyFirst")}</Note>}
          </section>
        </div>
      </div>
      {toast && <Toast>{toast}</Toast>}
    </main>
  );
}
