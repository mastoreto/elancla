import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_SEPARATOR = ".";
const HMAC_CONTEXT = "unsubscribe:";
const SUBSCRIBER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function signatureOf(secret: string, subscriberId: string): Buffer {
  return createHmac("sha256", secret)
    .update(`${HMAC_CONTEXT}${subscriberId}`)
    .digest();
}

/**
 * `<subscriberId>.<hmac>`: it is not stored, so anyone holding the secret can mint it and no
 * database row has to survive for the link to keep working. It only ever opens one door: the
 * unsubscribe of that subscriber.
 */
export function createUnsubscribeToken(
  secret: string,
  subscriberId: string,
): string {
  const signature = signatureOf(secret, subscriberId).toString("base64url");
  return `${subscriberId}${TOKEN_SEPARATOR}${signature}`;
}

/** The subscriber id the token was minted for, or `null` when it was altered or is not ours. */
export function verifyUnsubscribeToken(
  secret: string,
  token: string,
): string | null {
  const separatorAt = token.indexOf(TOKEN_SEPARATOR);
  if (separatorAt < 0) return null;
  const subscriberId = token.slice(0, separatorAt);
  // The id goes to a uuid column: anything else would be a database error, not a "no".
  if (!SUBSCRIBER_ID_PATTERN.test(subscriberId)) return null;
  const presented = Buffer.from(token.slice(separatorAt + 1), "base64url");
  const expected = signatureOf(secret, subscriberId);
  if (presented.length !== expected.length) return null;
  return timingSafeEqual(presented, expected) ? subscriberId : null;
}
