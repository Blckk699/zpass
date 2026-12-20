"use client";
// One-time code buttons on /dashboard/telegram. The code is shown only after a click and never put in a URL
// other than the t.me deep link the organizer opens themselves.
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { chatCodeAction, userCodeAction } from "./actions";

export function LinkAccountButton({ bot }: { bot: string }) {
  const t = useTranslations("telegram.dash");
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ink"
      size="lg"
      loading={pending}
      onClick={() =>
        start(async () => {
          const r = await userCodeAction();
          if ("code" in r) window.location.href = `https://t.me/${bot}?start=o_${r.code}`;
        })
      }
    >
      {t("linkAccount")}
    </Button>
  );
}

export function ChatCodeButton({ offerId }: { offerId: string }) {
  const t = useTranslations("telegram.dash");
  const [code, setCode] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (code) {
    return (
      <span className="flex flex-col gap-1">
        <span className="text-body-sm text-text-muted">{t("code")}</span>
        <code className="font-mono text-amount select-all">/link {code}</code>
        <span className="text-caption text-text-muted">{t("codeValid")}</span>
      </span>
    );
  }
  return (
    <Button
      variant="text"
      size="sm"
      loading={pending}
      onClick={() =>
        start(async () => {
          const r = await chatCodeAction(offerId);
          if ("code" in r) setCode(r.code);
        })
      }
    >
      {t("getCode")}
    </Button>
  );
}
