/*
 * What must never end up in something that ships to a browser or a phone (D-63): the CHALLENGE
 * site key lives only on the site's server. The patterns catch a key even when nobody knows its
 * value; the literal values (taken from the environment of the build) catch any leak of a real one.
 */

export interface SecretFinding {
  file: string;
  rule: string;
}

interface PatternRule {
  name: string;
  pattern: RegExp;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
/** `sk_<keyId>_<secret>`, as `formatSiteKey` builds it in the API (32 random bytes, base64url). */
const SITE_KEY_PATTERN = new RegExp(`sk_${UUID}_[A-Za-z0-9_-]{43}`);

/** Shapes of a secret, whatever its value. */
export const SECRET_PATTERNS: readonly PatternRule[] = [
  { name: "a site key (sk_<id>_<secret>)", pattern: SITE_KEY_PATTERN },
  {
    name: "a private key block",
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  },
  { name: "an AWS access key id", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
];

/**
 * Names of server-only variables. Public output (a browser asset, the app bundle) has no reason to
 * mention them: when one shows up, a server module was bundled into it.
 */
export const SERVER_ONLY_NAMES = [
  "CHALLENGE_SITE_API_KEY",
  "SITE_API_KEY",
  "VAPID_PRIVATE_KEY",
  "OPENAI_API_KEY",
] as const;

/** Variables whose literal value must not appear anywhere in the output. */
export const SECRET_ENV_NAMES = [
  "CHALLENGE_SITE_API_KEY",
  "SITE_API_KEY",
  "VAPID_PRIVATE_KEY",
  "OPENAI_API_KEY",
] as const;

/** A value shorter than this would match by chance (an empty or placeholder variable). */
const MIN_SECRET_LENGTH = 16;

export interface ScanOptions {
  /** Also refuse the names of server-only variables (for public output). */
  refuseServerNames: boolean;
  /** Environment to read the literal secret values from. */
  env: Readonly<Record<string, string | undefined>>;
}

/** `SITE_API_KEY` must not match inside `CHALLENGE_SITE_API_KEY`. */
function mentionsName(content: string, name: string): boolean {
  return new RegExp(`(?<![A-Z0-9_])${name}(?![A-Z0-9_])`).test(content);
}

/** The rules a piece of text breaks (empty when it is clean). */
export function findSecrets(content: string, options: ScanOptions): string[] {
  const broken: string[] = [];
  for (const { name, pattern } of SECRET_PATTERNS) {
    if (pattern.test(content)) broken.push(name);
  }
  if (options.refuseServerNames) {
    for (const name of SERVER_ONLY_NAMES) {
      if (mentionsName(content, name))
        broken.push(`the server-only name ${name}`);
    }
  }
  for (const name of SECRET_ENV_NAMES) {
    const value = options.env[name];
    if (value && value.length >= MIN_SECRET_LENGTH && content.includes(value))
      broken.push(`the value of ${name}`);
  }
  return broken;
}
