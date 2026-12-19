// Supported UI languages. Locale lives in the `zpass_locale` cookie (no URL prefix, so QR links stay short).
export const LOCALES = ["en", "ru", "kk"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "zpass_locale";
export const LOCALE_LABELS: Record<Locale, string> = { en: "EN", ru: "RU", kk: "KZ" };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}
