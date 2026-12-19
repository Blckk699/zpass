// Ed25519 pass keys. Uses the async API (WebCrypto SHA-512), so it works in browsers and Node 24 alike.
import * as ed from "@noble/ed25519";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import { challengeMessage, type ChallengePurpose } from "./protocol";

export interface PassKey {
  secretHex: string;
  pubkeyHex: string;
}

export async function generatePassKey(): Promise<PassKey> {
  const sk = ed.utils.randomSecretKey();
  const pk = await ed.getPublicKeyAsync(sk);
  return { secretHex: bytesToHex(sk), pubkeyHex: bytesToHex(pk) };
}

export async function pubkeyFromSecret(secretHex: string): Promise<string> {
  return bytesToHex(await ed.getPublicKeyAsync(hexToBytes(secretHex)));
}

export async function signChallenge(
  secretHex: string,
  purpose: ChallengePurpose,
  challengeId: string,
  offerId: string,
): Promise<string> {
  const sig = await ed.signAsync(challengeMessage(purpose, challengeId, offerId), hexToBytes(secretHex));
  return bytesToHex(sig);
}

export async function verifyChallenge(
  pubkeyHex: string,
  sigHex: string,
  purpose: ChallengePurpose,
  challengeId: string,
  offerId: string,
): Promise<boolean> {
  try {
    return await ed.verifyAsync(hexToBytes(sigHex), challengeMessage(purpose, challengeId, offerId), hexToBytes(pubkeyHex));
  } catch {
    return false;
  }
}
