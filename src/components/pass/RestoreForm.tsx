"use client";
// Paste a backup link (`…/p/<orderId>#k=…&o=…`) to bring a pass into this browser. The link is opened locally:
// /p/<orderId> imports the fragment, which never reaches the server.
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, Input } from "@/components/ui";
import { parseBackupFragment } from "@/lib/pass-backup";

/** Returns "/p/<id>#…" for a complete backup link, else null. */
export function backupTarget(raw: string): string | null {
  const text = raw.trim();
  const m = /\/p\/([0-9a-f]{32})\/?(#.*)$/i.exec(text);
  if (!m || !parseBackupFragment(m[2])) return null;
  return `/p/${m[1].toLowerCase()}${m[2]}`;
}

export function RestoreForm({ initialError = false, autoFocus }: { initialError?: boolean; autoFocus?: boolean }) {
  const t = useTranslations("pass.missing");
  const [value, setValue] = useState("");
  const [error, setError] = useState(initialError);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const target = backupTarget(value);
    if (!target) return setError(true);
    const [path, hash] = [target.slice(0, target.indexOf("#")), target.slice(target.indexOf("#"))];
    if (window.location.pathname === path) {
      window.location.hash = hash;
      window.location.reload();
    } else {
      window.location.assign(target);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <Field label={t("field")} hint={t("hint")} error={error ? t("badLink") : undefined}>
        {(p) => (
          <Input
            {...p}
            mono
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            autoFocus={autoFocus}
            placeholder="https://…/p/…#k=…"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(false);
            }}
          />
        )}
      </Field>
      <Button type="submit" variant="primary" size="lg" block>
        {t("restore")}
      </Button>
    </form>
  );
}
