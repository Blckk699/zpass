// Join-challenge message for the Telegram bot (#39). Browser-safe.
// Domain-separated from door/course challenges by the purpose word "telegram":
// a signature made here can never answer a check-in or course challenge, and vice versa.
import * as ed from "@noble/ed25519";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export function tgJoinMessage(joinId: string, offerId: string): Uint8Array {
  return utf8ToBytes(`ZPASS1|telegram|${joinId}|${offerId}`);
}

export async function signTgJoin(secretHex: string, joinId: string, offerId: string): Promise<string> {
  return bytesToHex(await ed.signAsync(tgJoinMessage(joinId, offerId), hexToBytes(secretHex)));
}

export async function verifyTgJoin(pubkeyHex: string, sigHex: string, joinId: string, offerId: string): Promise<boolean> {
  try {
    return await ed.verifyAsync(hexToBytes(sigHex), tgJoinMessage(joinId, offerId), hexToBytes(pubkeyHex));
  } catch {
    return false;
  }
}
