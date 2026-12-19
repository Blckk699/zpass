"use client";
// README "LanguageSwitcher": EN RU KZ as plain text on tablet+ (current in text colour, others muted);
// on phones only the current code, which opens a menu (the one shadowed float) with full names and a check.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/i18n/locales";
import { Icon } from "@/components/ui/Icon";

// Endonyms: each language is named in itself, so they are not translated.
const NAMES: Record<Locale, string> = { en: "English", ru: "Русский", kk: "Қазақша" };

export function LanguageSwitcher({ current, label }: { current: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  async function pick(locale: string) {
    setOpen(false);
    if (locale === current) return;
    await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale }),
    });
    start(() => router.refresh());
  }

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const cur = (LOCALES as readonly string[]).includes(current) ? (current as Locale) : "en";

  return (
    <div className="relative shrink-0" data-pending={pending || undefined}>
      {/* tablet and up: three codes */}
      <div role="group" aria-label={label} className="hidden gap-3 md:flex">
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            lang={l}
            onClick={() => pick(l)}
            aria-pressed={l === cur}
            aria-label={NAMES[l]}
            className={`cursor-pointer py-3.5 ${l === cur ? "text-text" : "text-text-muted hover:text-text"}`}
          >
            {LOCALE_LABELS[l]}
          </button>
        ))}
      </div>
      {/* phone: the current code opens a menu */}
      <button
        ref={btnRef}
        type="button"
        className="-mr-2 min-h-11 min-w-11 cursor-pointer px-2 md:hidden"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${NAMES[cur]}`}
        onClick={() => setOpen((o) => !o)}
      >
        {LOCALE_LABELS[cur]}
      </button>
      {open && (
        <div ref={menuRef} role="menu" aria-label={label} className="zp-menu absolute right-0 top-full z-[300] mt-1 md:hidden">
          {LOCALES.map((l) => (
            <button key={l} type="button" role="menuitemradio" aria-checked={l === cur} lang={l} onClick={() => pick(l)}>
              {NAMES[l]}
              {l === cur && <Icon name="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
