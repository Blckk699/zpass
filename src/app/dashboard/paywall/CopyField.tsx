"use client";
// One copyable line (reader link or embed snippet) with a quiet Copy button.
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";

export function CopyField({ label, value }: { label: string; value: string }) {
  const t = useTranslations("paywall.dash");
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-label text-text-muted">{label}</span>
      <div className="zp-copyrow">
        <span className="zp-copyrow__text" title={value}>{value}</span>
        <Button
          variant="text"
          size="sm"
          onClick={() =>
            navigator.clipboard.writeText(value).then(
              () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              },
              () => {},
            )
          }
        >
          {copied ? t("copied") : t("copy")}
        </Button>
      </div>
    </div>
  );
}
