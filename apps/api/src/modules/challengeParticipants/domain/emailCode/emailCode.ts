import { randomInt } from "node:crypto";
import { PARTICIPANT_EMAIL_CODE_LENGTH } from "@ancla/contracts";
import { safeEqualHex, sha256Hex } from "../../../../core/crypto";

export const EMAIL_CODE_TTL_MINUTES = 10;
export const EMAIL_CODE_MAX_ATTEMPTS = 5;
/** Codes sent to one email inside one TTL; past it the request is accepted but nothing is sent. */
export const EMAIL_CODE_MAX_ACTIVE = 3;

const MS_PER_MINUTE = 60_000;
const CODE_SPACE = 10 ** PARTICIPANT_EMAIL_CODE_LENGTH;

/** The hash binds the code to its email, so a code of one address never works for another. */
export function hashEmailCode(email: string, code: string): string {
  return sha256Hex(`${email}:${code}`);
}

export function issueEmailCode(
  email: string,
  now: Date,
): { code: string; hash: string; expiresAt: Date } {
  const code = String(randomInt(0, CODE_SPACE)).padStart(
    PARTICIPANT_EMAIL_CODE_LENGTH,
    "0",
  );
  return {
    code,
    hash: hashEmailCode(email, code),
    expiresAt: new Date(now.getTime() + EMAIL_CODE_TTL_MINUTES * MS_PER_MINUTE),
  };
}

export function emailCodeMatches(
  email: string,
  code: string,
  storedHash: string,
): boolean {
  return safeEqualHex(hashEmailCode(email, code), storedHash);
}
