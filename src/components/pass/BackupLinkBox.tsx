"use client";
// README "BackupLinkBox": a plain section — heading, one sentence, the masked link on an underline, one copy button,
// one warning line. On /pay (paid) the copy button is the screen's primary; on /p it is a default button.
// The link carries the secret in the URL fragment only (never sent to the server).
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Note, Toast } from "@/components/ui";
import { backupLink } from "@/lib/pass-backup";
import type { StoredPass } from "@/lib/pass-store";
import { useFlash } from "./useFlash";

export function BackupLinkBox({
  pass,
  primary = false,
  onCopied,
}: {
  pass: Pick<StoredPass, "orderId" | "offerId" | "secretHex">;
  /** /pay paid: "Save your backup link" and the copy button is the one primary on the screen. */
  primary?: boolean;
  onCopied?: () => void;
}) {
  const t = useTranslations("pass");
  const tc = useTranslations("common.system");
  const [shown, setShown] = useState(false);
  const [copied, flashCopied] = useFlash<boolean>(2000);
  const [toast, flashToast] = useFlash<string>(4000);
  const link = backupLink(window.location.origin, pass);
  const masked = useMemo(() => {
    const host = window.location.host;
    return `${host}/p/${pass.orderId.slice(0, 8)}#k=••••••••`;
  }, [pass.orderId]);

  // Rendered only on the client (after the pass is read from IndexedDB), so `navigator` is safe here.
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      flashCopied(true);
      flashToast(tc("linkCopied"));
      onCopied?.();
    } catch {
      // Clipboard blocked: reveal the link so it can be selected by hand.
      setShown(true);
    }
  }

  return (
    <section className="zp-sec" aria-labelledby="backup-title">
      <h2 id="backup-title">{primary ? t("backup.titleSave") : t("backup.title")}</h2>
      <p className="zp-measure">{t("backup.body")}</p>
      <div className="zp-copyrow">
        {shown ? (
          <span className="zp-copyrow__text select-all" style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>
            {link}
          </span>
        ) : (
          <span className="zp-copyrow__text">{masked}</span>
        )}
        <Button variant="text" size="sm" onClick={() => setShown((s) => !s)} aria-pressed={shown}>
          {shown ? t("backup.hide") : t("backup.show")}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button variant={primary ? "primary" : "default"} size="lg" className="flex-1" onClick={copy}>
          {copied ? t("backup.copied") : t("backup.copy")}
        </Button>
        {canShare && (
          <Button variant="text" onClick={() => navigator.share({ title: "ZPass", url: link }).then(() => onCopied?.(), () => {})}>
            {t("backup.share")}
          </Button>
        )}
      </div>
      <Note>{t("backup.warning")}</Note>
      {toast && <Toast>{toast}</Toast>}
    </section>
  );
}
