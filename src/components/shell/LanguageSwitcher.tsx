"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES, LOCALE_LABELS } from "@/i18n/locales";

export function LanguageSwitcher({ current, label }: { current: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  async function pick(locale: string) {
    if (locale === current) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale }),
    });
    start(() => router.refresh());
  }

  return (
    <div role="group" aria-label={label} className="ml-0.5 sm:ml-1 flex shrink-0 rounded-lg border border-border p-0.5 text-xs font-medium" data-pending={pending}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => pick(l)}
          aria-pressed={l === current}
          className={`rounded-md px-1.5 sm:px-2 py-1.5 transition-colors ${
            l === current ? "bg-accent text-accent-ink" : "text-muted hover:text-foreground"
          }`}
        >
          {LOCALE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
