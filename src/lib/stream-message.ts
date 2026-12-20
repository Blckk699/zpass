// Stream donations (#36): donor message rules. Pure, safe for browser and server.
import { utf8ToBytes } from "@noble/hashes/utils.js";
import { MEMO_MESSAGE_MAX_BYTES } from "./protocol";

/** Visible length limit for a donor message (characters). Also bounded by the memo space (MEMO_MESSAGE_MAX_BYTES). */
export const DONOR_MESSAGE_MAX_CHARS = 140;

// Control characters, zero-width and bidi-override characters: invisible tricks on a stream overlay.
// eslint-disable-next-line no-control-regex
const INVISIBLE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

export type DonorMessageResult = { ok: true; message: string | null } | { ok: false; error: "too_long" | "bad_message" };

/**
 * Normalizes a donor message: NFC, invisible characters removed, line breaks and runs of whitespace collapsed to one
 * space, trimmed. Empty → null (no message). Rejects messages over DONOR_MESSAGE_MAX_CHARS characters or the memo space.
 * HTML needs no escaping here: React escapes text on render; the overlay never uses innerHTML.
 */
export function sanitizeDonorMessage(raw: unknown): DonorMessageResult {
  if (raw === undefined || raw === null) return { ok: true, message: null };
  if (typeof raw !== "string") return { ok: false, error: "bad_message" };
  const text = raw.normalize("NFC").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
  if (!text) return { ok: true, message: null };
  if ([...text].length > DONOR_MESSAGE_MAX_CHARS || utf8ToBytes(text).length > MEMO_MESSAGE_MAX_BYTES) {
    return { ok: false, error: "too_long" };
  }
  return { ok: true, message: text };
}

// Basic profanity mask for what goes on air (RU/KK mat roots + a few English words). The stored message is untouched;
// the organizer can also hide a message from the dashboard.
const PROFANITY = [
  /х[уy][йиеёяю]\p{L}*/giu,
  /п[иi]зд\p{L}*/giu,
  /(?:^|(?<=[\s\p{P}]))(?:за|по|на|от|у|вы|раз)?[её]б\p{L}*/giu,
  /бля\p{L}*/giu,
  /муда[кч]\p{L}*/giu,
  /f+u+c+k+\p{L}*/giu,
  /sh[i1]t+\p{L}*/giu,
  /\bc+u+n+t+\p{L}*/giu,
  /\bn[i1]gg\p{L}*/giu,
];

export function maskProfanity(text: string): string {
  let out = text;
  for (const re of PROFANITY) out = out.replace(re, (w) => w[0] + "*".repeat(Math.max(2, [...w].length - 1)));
  return out;
}
