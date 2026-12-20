// Gift (claim) link for a pass bought as a present: `${origin}/gift/<orderId>#k=<secret>&o=<offerId>&m=<greeting>`.
// Same `#k=&o=` fragment as the backup link (src/lib/pass-backup.ts), plus an optional greeting `m` (UTF-8,
// base64url). Everything after `#` stays on the devices of the giver and the recipient: browsers never send the
// fragment to the server, so neither the key nor the greeting is ever stored by ZPass.
import { backupLink, parseBackupFragment, type BackupFragment } from "./pass-backup";
import { base64UrlDecode, base64UrlEncode } from "./protocol";
import type { StoredPass } from "./pass-store";

/** Greeting length cap, in characters (code points). Keeps the link short enough for any messenger. */
export const GREETING_MAX = 200;

/** Trims, drops control characters (keeps line breaks), collapses 3+ blank lines and caps the length. */
export function cleanGreeting(s: string | null | undefined): string {
  if (!s) return "";
  // eslint-disable-next-line no-control-regex
  const noCtl = s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "");
  const collapsed = noCtl.replace(/\n{3,}/g, "\n\n").trim();
  return Array.from(collapsed).slice(0, GREETING_MAX).join("").trim();
}

export function giftLink(
  origin: string,
  pass: Pick<StoredPass, "orderId" | "offerId" | "secretHex">,
  greeting?: string,
): string {
  // Build from the backup link so both formats can never drift apart.
  const backup = new URL(backupLink(origin, pass));
  const m = cleanGreeting(greeting);
  const hash = backup.hash + (m ? `&m=${base64UrlEncode(new TextEncoder().encode(m))}` : "");
  return `${origin.replace(/\/+$/, "")}/gift/${encodeURIComponent(pass.orderId)}${hash}`;
}

export interface GiftFragment extends BackupFragment {
  greeting: string;
}

/** Parses `#k=…&o=…[&m=…]`. Null when the key part is missing or invalid; a broken greeting is just dropped. */
export function parseGiftFragment(hash: string): GiftFragment | null {
  const base = parseBackupFragment(hash);
  if (!base) return null;
  const m = new URLSearchParams(hash.replace(/^#/, "")).get("m");
  let greeting = "";
  if (m) {
    try {
      greeting = cleanGreeting(new TextDecoder("utf-8", { fatal: true }).decode(base64UrlDecode(m)));
    } catch {
      greeting = "";
    }
  }
  return { ...base, greeting };
}
