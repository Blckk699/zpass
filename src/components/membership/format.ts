// Membership dates (#41): "19 Jan 2027" / "19 января 2027" in Almaty time; numeric in Kazakh (browsers lack kk month names).
export function formatValidUntil(ms: number, locale: string): string {
  const tag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  return new Intl.DateTimeFormat(tag, {
    ...(locale === "kk" ? { day: "2-digit", month: "2-digit", year: "numeric" } : { day: "numeric", month: locale === "en" ? "short" : "long", year: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Etc/GMT-5",
  } as Intl.DateTimeFormatOptions).format(new Date(ms));
}
