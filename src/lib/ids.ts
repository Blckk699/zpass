// Random identifiers and secrets (server or browser; both have WebCrypto).
import { bytesToHex } from "@noble/hashes/utils.js";

export function randomHex(bytes = 16): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return bytesToHex(b);
}

/** Public ids (orders, offers): 128-bit, URL-safe. */
export const newId = () => randomHex(16);
/** Secrets (checker tokens, admin tokens, session tokens, challenge nonces): 256-bit. */
export const newSecret = () => randomHex(32);

// Russian + Kazakh Cyrillic → Latin, so slugs stay ASCII (short, survive copy-paste into messengers).
const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", ә: "a", ғ: "g", қ: "q", ң: "n", ө: "o", ұ: "u", ү: "u", һ: "h", і: "i",
};

export function transliterate(text: string): string {
  return [...text.toLowerCase()].map((c) => TRANSLIT[c] ?? c).join("");
}

/** ASCII-only slug: transliterated title + random suffix. */
export function slugify(title: string): string {
  const base = transliterate(title)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return `${base || "offer"}-${randomHex(3)}`;
}
