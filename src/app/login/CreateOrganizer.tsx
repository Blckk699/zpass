"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

export function CreateOrganizer() {
  const t = useTranslations("onboarding");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/organizer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(["bad_name", "limit_reached", "rate_limited"].includes(body?.error) ? `error.${body.error}` : "error.generic");
        return;
      }
      setLink(`${window.location.origin}${body.loginPath}`);
    } catch {
      setError("error.generic");
    } finally {
      setBusy(false);
    }
  }

  if (link) {
    return (
      <div className="mt-4 flex flex-col gap-3">
        <p role="alert" className="rounded-xl border border-accent bg-accent/10 p-3 text-sm">{t("linkWarning")}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label={t("linkLabel")}
            className="h-11 w-full rounded-xl border border-border bg-surface px-3 font-mono text-xs" />
          <button type="button" className="btn-secondary" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>
            {copied ? t("copied") : t("copy")}
          </button>
        </div>
        <Link href="/dashboard/wallet" className="btn-primary self-start">{t("continueToWallet")}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex-1 text-sm font-medium">
        {t("nameLabel")}
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required placeholder={t("namePlaceholder")}
          className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3" />
      </label>
      <button type="submit" className="btn-primary" disabled={busy || !name.trim()}>{busy ? t("creating") : t("createButton")}</button>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400 sm:basis-full">{t(error)}</p>}
    </form>
  );
}
