"use client";
// README "BackupLinkBox" anatomy reused: the link on an underline (zp-copyrow) and one copy button. No box.
import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

const noop = () => () => {};

/**
 * Absolute link (origin + path) with a copy button. The origin is read in the browser, so it works behind any proxy.
 * `secret`: the fragment (#t=…) is masked on screen (screen sharing, shoulder surfing); the copy is the full link.
 */
export function CopyLink({ path, secret = false, primary = false, labelledBy }: { path: string; secret?: boolean; primary?: boolean; labelledBy?: string }) {
  const t = useTranslations("event");
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const url = origin + path;
  const shown = secret ? url.replace(/#.*$/, "#t=••••••••") : url;
  return (
    <div className="zp-copyrow" aria-labelledby={labelledBy} role="group">
      <code className="zp-copyrow__text" title={secret ? undefined : url}>{shown}</code>
      <Button
        variant={primary ? "primary" : "text"}
        size={primary ? "md" : undefined}
        className="shrink-0"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            /* clipboard blocked: the public link is selectable */
          }
        }}
      >
        <span aria-live="polite">{copied ? t("links.copied") : t("links.copy")}</span>
      </Button>
    </div>
  );
}
