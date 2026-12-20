// Backup link for a browser-stored pass: `${origin}/p/<orderId>#k=<base64url(secret)>&o=<offerId>`.
// The part after `#` is a URL fragment: browsers never send it in HTTP requests (not in the request line,
// not in Referer), so the secret stays on the user's devices. Never put the secret in a query string or body.
import { pubkeyFromSecret } from "./crypto";
import { savePass, type StoredPass } from "./pass-store";
import { base64UrlDecode, base64UrlEncode } from "./protocol";

const HEX32 = /^[0-9a-f]{64}$/;

function hexToBytes(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
}
function bytesToHex(b: Uint8Array): string {
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export function backupLink(origin: string, pass: Pick<StoredPass, "orderId" | "offerId" | "secretHex">): string {
  if (!HEX32.test(pass.secretHex)) throw new Error("invalid secret");
  const k = base64UrlEncode(hexToBytes(pass.secretHex));
  return `${origin.replace(/\/+$/, "")}/p/${encodeURIComponent(pass.orderId)}#k=${k}&o=${encodeURIComponent(pass.offerId)}`;
}

export interface BackupFragment {
  secretHex: string;
  offerId: string;
}

/** Parses `#k=...&o=...`. Returns null when absent or invalid (wrong length, bad base64url, missing offer). */
export function parseBackupFragment(hash: string): BackupFragment | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const k = params.get("k");
  const o = params.get("o");
  if (!k || !o) return null;
  let bytes: Uint8Array;
  try {
    bytes = base64UrlDecode(k);
  } catch {
    return null;
  }
  if (bytes.length !== 32) return null;
  return { secretHex: bytesToHex(bytes), offerId: o };
}

/** Validates the fragment, derives the pubkey and stores the pass. Does not touch the URL. */
/** Builds the pass a backup fragment describes, without storing it (#65: the caller checks it first). */
export async function readBackup(orderId: string, hash: string): Promise<StoredPass | null> {
  const frag = parseBackupFragment(hash);
  if (!frag) return null;
  return {
    orderId,
    offerId: frag.offerId,
    secretHex: frag.secretHex,
    pubkeyHex: await pubkeyFromSecret(frag.secretHex),
    createdAt: Date.now(),
  };
}

export async function importBackup(
  orderId: string,
  hash: string,
  save: (p: StoredPass) => Promise<unknown> = savePass,
): Promise<StoredPass | null> {
  const frag = parseBackupFragment(hash);
  if (!frag) return null;
  const pass: StoredPass = {
    orderId,
    offerId: frag.offerId,
    secretHex: frag.secretHex,
    pubkeyHex: await pubkeyFromSecret(frag.secretHex),
    createdAt: Date.now(),
  };
  await save(pass);
  return pass;
}

/** Removes the fragment from the address bar (and history entry) after a successful import. */
export function stripFragment(): void {
  history.replaceState(null, "", window.location.pathname + window.location.search);
}
