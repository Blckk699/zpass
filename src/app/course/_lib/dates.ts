// Short dates in Astana time (UTC+5, no DST) for course and fundraiser screens: "20 дек, 19:42", "19 Dec".
// Kazakh month abbreviations are spelled out because browser kk-KZ data renders "2026 M12 19".
const KK_MONTHS = ["қаң", "ақп", "нау", "сәу", "мам", "мау", "шіл", "там", "қыр", "қаз", "қар", "жел"];
const ASTANA_MS = 5 * 60 * 60 * 1000;

/** "20 дек" / "20 Dec" / "20 жел" (with the year when it is not the current one). */
export function shortDay(ms: number, locale: string, now = Date.now()): string {
  const d = new Date(ms + ASTANA_MS);
  const year = d.getUTCFullYear() !== new Date(now + ASTANA_MS).getUTCFullYear() ? ` ${d.getUTCFullYear()}` : "";
  if (locale === "kk") return `${d.getUTCDate()} ${KK_MONTHS[d.getUTCMonth()]}${year}`;
  const month = new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", { month: "short", timeZone: "UTC" })
    .format(d)
    .replace(/\.$/, "");
  return `${d.getUTCDate()} ${month}${year}`;
}

/** "20 дек, 19:42". */
export function shortDayTime(ms: number, locale: string, now = Date.now()): string {
  const d = new Date(ms + ASTANA_MS);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${shortDay(ms, locale, now)}, ${hh}:${mm}`;
}
