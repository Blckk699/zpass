"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { backupLink } from "@/lib/pass-backup";
import type { StoredPass } from "@/lib/pass-store";

/** Big "Save your backup link" block. The link carries the secret in the URL fragment only (never sent to the server). */
export function BackupLinkBox({ pass }: { pass: Pick<StoredPass, "orderId" | "offerId" | "secretHex"> }) {
  const t = useTranslations("pass");
  const [copied, setCopied] = useState(false);
  const link = backupLink(window.location.origin, pass);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the link is selectable below */
    }
  }

  return (
    <section className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 space-y-3">
      <h2 className="text-xl font-bold">{t("backup.title")}</h2>
      <p className="text-sm text-amber-900">{t("backup.warning")}</p>
      <input
        readOnly
        value={link}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 font-mono text-xs"
        aria-label={t("backup.title")}
      />
      <div className="flex flex-wrap gap-2">
        <button onClick={copy} className="flex-1 rounded-xl bg-black px-4 py-3 font-semibold text-white active:opacity-80">
          {copied ? t("backup.copied") : t("backup.copy")}
        </button>
        {canShare && (
          <button
            onClick={() => navigator.share({ title: "ZPass", url: link }).catch(() => {})}
            className="flex-1 rounded-xl border border-black px-4 py-3 font-semibold active:opacity-80"
          >
            {t("backup.share")}
          </button>
        )}
      </div>
      <p className="text-xs text-amber-900">{t("backup.secretNote")}</p>
    </section>
  );
}
