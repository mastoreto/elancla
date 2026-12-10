import { generateSecret, sha256Hex } from "../../../../core/crypto";

const TOKEN_BYTES = 32;

/** A device token of a participant (D-62): 256 bits, only its SHA-256 is stored. */
export function issueParticipantToken(): { token: string; hash: string } {
  const token = generateSecret(TOKEN_BYTES);
  return { token, hash: sha256Hex(token) };
}

export function hashParticipantToken(token: string): string {
  return sha256Hex(token);
}
