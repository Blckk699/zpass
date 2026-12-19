// What a pass opens, as shown on the pass block (README "PassCard"): the offer type, title and, for events, when.
// Built on the server (pages under /pay, /p) from the offer row; the client only renders it.
import type { OfferType } from "@/db/schema";

export interface PassMeta {
  offerId: string;
  type: OfferType;
  title: string;
  /** "20 декабря, 19:00" (Almaty time), events only. */
  when: string | null;
}

/** Day, month and time in Almaty (UTC+5), e.g. "20 декабря, 19:00" / "20 Dec, 19:00". */
export function passWhen(ms: number | null | undefined, locale: string): string | null {
  if (!ms) return null;
  const tag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  const parts = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: locale === "en" ? "short" : "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Etc/GMT-5",
  }).formatToParts(new Date(ms));
  const p = (type: string) => parts.find((x) => x.type === type)?.value ?? "";
  return `${p("day")} ${p("month")}, ${p("hour")}:${p("minute")}`;
}

/** "3 412 761" with thin no-break spaces (block heights). */
export function groupDigits(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
}

/** ZEC with exactly 8 decimals ("0.00728590"), exact for any zatoshi amount (README "Numbers"). */
export function zec8(zat: number | bigint): string {
  const z = BigInt(zat);
  return `${z / 100_000_000n}.${(z % 100_000_000n).toString().padStart(8, "0")}`;
}
