"use client";
import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};
import { useTranslations } from "next-intl";

/** Absolute link (origin + path) with a copy button. The origin is read in the browser, so it works behind any proxy. */
export function CopyLink({ path, label, secret = false }: { path: string; label: string; secret?: boolean }) {
  const t = useTranslations("event");
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const url = origin + path;
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <div className={`mt-1 flex items-stretch gap-2 rounded-xl border ${secret ? "border-red-300 dark:border-red-900" : "border-border"} bg-surface p-1.5`}>
        <code className="min-w-0 flex-1 self-center truncate px-2 font-mono text-sm" title={url}>{url}</code>
        <button
          type="button"
          className="btn-secondary min-h-10 shrink-0 px-3 text-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              /* clipboard blocked: the link is selectable */
            }
          }}
        >
          {copied ? t("links.copied") : t("links.copy")}
        </button>
      </div>
    </div>
  );
}
