import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SALT_BYTES = 16;
const HASH_BYTES = 32;
const SEPARATOR = ":";
const TOKEN_PURPOSE = "maintenance-preview";

/** `salt:hash` (hex). scrypt keeps a stolen row from giving the key away cheaply. */
export function hashMaintenancePreviewKey(key: string): string {
  const salt = randomBytes(SALT_BYTES);
  const hash = scryptSync(key, salt, HASH_BYTES);
  return `${salt.toString("hex")}${SEPARATOR}${hash.toString("hex")}`;
}

export function verifyMaintenancePreviewKey(
  key: string,
  stored: string,
): boolean {
  const [saltHex, hashHex] = stored.split(SEPARATOR);
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(key, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

/**
 * What the web keeps in its cookie. Derived from the stored hash, which never leaves the database:
 * it cannot be forged, and changing or removing the key revokes every token at once.
 */
export function maintenancePreviewTokenOf(stored: string): string {
  return createHash("sha256")
    .update(`${TOKEN_PURPOSE}${SEPARATOR}${stored}`)
    .digest("hex");
}

export function isMaintenancePreviewToken(
  token: string,
  stored: string,
): boolean {
  const expected = Buffer.from(maintenancePreviewTokenOf(stored), "hex");
  const actual = Buffer.from(token, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
