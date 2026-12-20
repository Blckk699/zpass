"use client";
// #64: "Get a new sign-in link" — shows the new private link once, with a copy action.
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox, Note, Surface } from "@/components/ui";
import { rotateLoginLink } from "./actions";

export function LoginLink() {
  const t = useTranslations("onboarding.rotate");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  if (link) {
    return (
      <div className="flex flex-col gap-3">
        <Surface variant="well" aria-label={t("linkLabel")} className="select-all break-all">{link}</Surface>
        <div>
          <Button variant="text" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {})}>
            {copied ? t("copied") : t("copy")}
          </Button>
        </div>
        <Note tone="alert">{t("shownOnce")}</Note>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-text-muted">{t("body")}</p>
      <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)}>{t("sure")}</Checkbox>
      {error && <Note tone="alert">{t("error")}</Note>}
      <div>
        <Button
          disabled={!sure}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            setError(false);
            const r = await rotateLoginLink().catch(() => ({ ok: false as const }));
            setBusy(false);
            if (r.ok) setLink(`${window.location.origin}${r.path}`);
            else setError(true);
          }}
        >
          {t("button")}
        </Button>
      </div>
    </div>
  );
}
