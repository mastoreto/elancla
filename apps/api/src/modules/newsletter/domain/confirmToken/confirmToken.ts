import { generateSecret, sha256Hex } from "../../../../core/crypto";

export const CONFIRM_TOKEN_TTL_DAYS = 7;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export interface IssuedConfirmToken {
  /** What goes in the email link; never stored. */
  token: string;
  /** What is stored: whoever reads the table cannot confirm anyone. */
  hash: string;
  expiresAt: Date;
}

export const hashConfirmToken = (token: string): string => sha256Hex(token);

/** 32 random bytes in base64url that expire after `CONFIRM_TOKEN_TTL_DAYS`. */
export function issueConfirmToken(now: Date): IssuedConfirmToken {
  const token = generateSecret();
  return {
    token,
    hash: hashConfirmToken(token),
    expiresAt: new Date(
      now.getTime() + CONFIRM_TOKEN_TTL_DAYS * MILLISECONDS_PER_DAY,
    ),
  };
}
