"use client";
// The no-account path: a name, then the private sign-in link shown once in a well with a copy action and a plain
// warning. Behaviour unchanged: POST /api/organizer → { loginPath } (rate limited server-side).
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, ButtonLink, Field, Input, Note, Surface } from "@/components/ui";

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
        setError(["bad_name", "limit_reached", "rate_limited", "already_signed_in"].includes(body?.error) ? `error.${body.error}` : "error.generic");
        return;
      }
      setLink(`${window.location.origin}${body.loginPath}`);
    } catch {
      setError("error.generic");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      /* clipboard blocked: the link in the well is selectable */
    }
  }

  if (link) {
    return (
      <div className="mt-2 flex flex-col gap-4">
        <h3 id="link-h" className="text-title-md">{t("linkTitle")}</h3>
        <p className="text-text-muted">{t("linkBody")}</p>
        <Surface variant="well" aria-label={t("linkLabel")} className="select-all">{link}</Surface>
        <div>
          <Button variant="text" onClick={copy} aria-live="polite">{copied ? t("copied") : t("copy")}</Button>
        </div>
        <Note tone="alert">{t("linkWarning")}</Note>
        <div>
          <ButtonLink href="/dashboard/wallet" variant="primary" size="lg" className="max-sm:w-full">{t("continueToWallet")}</ButtonLink>
        </div>
      </div>
    );
  }

  const fieldError = error === "error.bad_name" ? t(error) : undefined;
  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-6">
      <Field label={t("nameLabel")} hint={t("nameHint")} error={fieldError}>
        {(p) => (
          <Input {...p} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoComplete="organization"
            placeholder={t("namePlaceholder")} />
        )}
      </Field>
      {error && !fieldError && <Note tone="alert">{t(error)}</Note>}
      <div>
        <Button type="submit" variant="primary" size="lg" loading={busy} disabled={!name.trim()} className="max-sm:w-full">{t("createButton")}</Button>
      </div>
    </form>
  );
}
