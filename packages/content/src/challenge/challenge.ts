// getChallenge(locale) and getDevotional(slug, locale): the summer challenge site's reads (D-61),
// with its own key (D-60). Same contract as the sermons: cached, last known good when the API
// fails; no edition before the first success, a devotional falls back to `null` (the site answers
// 404). A real 404 is a successful answer, so it is cached as `null`.
import type {
  PublicChallengeDto,
  PublicChallengeEditionDto,
  PublicDevotionalDto,
  PublicDevotionalSummaryDto,
} from "@ancla/contracts";
import { createCachedLoader } from "../cachedLoader";
import type { PublicClient } from "../publicClient";
import { createChallengeClientFromEnv, readCacheTtlMs } from "../site";

export type PublicChallenge = PublicChallengeDto;
export type PublicChallengeEdition = PublicChallengeEditionDto;
export type PublicDevotional = PublicDevotionalDto;
export type PublicDevotionalSummary = PublicDevotionalSummaryDto;

const CACHE_TTL_MS = 60_000;
// A slug is kebab-case and a locale a short code, so neither contains this character.
const KEY_SEPARATOR = ":";

export interface ChallengeLoaderOptions {
  /** `null` when the site is not configured for the API: no edition, no network. */
  client: PublicClient | null;
  now?: () => number;
  ttlMs?: number;
  warn?: (message: string, error: unknown) => void;
}

export type ChallengeLoader = (locale: string) => Promise<PublicChallenge>;
export type DevotionalLoader = (
  slug: string,
  locale: string,
) => Promise<PublicDevotional | null>;

/** What the site shows before the API answers once or when it is not configured: "coming soon". */
export function emptyChallenge(locale: string): PublicChallenge {
  return {
    locale,
    church: { name: "", url: "" },
    siteUrl: null,
    timezone: "America/Montevideo",
    edition: null,
    devotionals: [],
  };
}

export function createChallengeLoader(
  options: ChallengeLoaderOptions,
): ChallengeLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicChallenge>({
    load: (locale) => (client as PublicClient).getChallenge(locale),
    fallback: emptyChallenge,
    ttlMs,
    now,
    warn,
  });
  return function getChallenge(locale) {
    if (!client) return Promise.resolve(emptyChallenge(locale));
    return get(locale);
  };
}

export function createDevotionalLoader(
  options: ChallengeLoaderOptions,
): DevotionalLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicDevotional | null>({
    load: (key) => {
      const separator = key.lastIndexOf(KEY_SEPARATOR);
      return (client as PublicClient).getDevotional(
        key.slice(0, separator),
        key.slice(separator + 1),
      );
    },
    fallback: () => null,
    ttlMs,
    now,
    warn,
  });
  return function getDevotional(slug, locale) {
    if (!client) return Promise.resolve(null);
    return get(`${slug}${KEY_SEPARATOR}${locale}`);
  };
}

let challengeLoader: ChallengeLoader | null = null;
let devotionalLoader: DevotionalLoader | null = null;

function envClient(): PublicClient | null {
  return createChallengeClientFromEnv(process.env);
}

/** The active edition and its devotionals in `locale`. Server side only; never throws. */
export function getChallenge(locale: string): Promise<PublicChallenge> {
  challengeLoader ??= createChallengeLoader({
    client: envClient(),
    ttlMs: readCacheTtlMs(process.env),
  });
  return challengeLoader(locale);
}

/** A visible devotional of the active edition, or `null`. Server side only; never throws. */
export function getDevotional(
  slug: string,
  locale: string,
): Promise<PublicDevotional | null> {
  devotionalLoader ??= createDevotionalLoader({
    client: envClient(),
    ttlMs: readCacheTtlMs(process.env),
  });
  return devotionalLoader(slug, locale);
}
