// getPodcasts(locale) and getPodcastShow(slug, locale): the podcasts from the public API. Same
// contract as the sermons: cached, last known good when the API fails; the index is empty before
// the first success and a show falls back to `null` (the web answers 404). A real 404 is a
// successful answer, so it is cached as `null`.

import type {
  PublicPodcastCoverDto,
  PublicPodcastEpisodeDto,
  PublicPodcastHostDto,
  PublicPodcastIndexDto,
  PublicPodcastLinkDto,
  PublicPodcastShowDto,
  PublicPodcastShowSummaryDto,
} from "@ancla/contracts";
import { createCachedLoader } from "../cachedLoader";
import type { PublicClient } from "../publicClient";
import { createPublicClientFromEnv, readCacheTtlMs } from "../site";

export type PublicPodcastIndex = PublicPodcastIndexDto;
export type PublicPodcastShow = PublicPodcastShowDto;
export type PublicPodcastShowSummary = PublicPodcastShowSummaryDto;
export type PublicPodcastEpisode = PublicPodcastEpisodeDto;
export type PublicPodcastCover = PublicPodcastCoverDto;
export type PublicPodcastHost = PublicPodcastHostDto;
export type PublicPodcastLink = PublicPodcastLinkDto;

const CACHE_TTL_MS = 60_000;
// A slug is kebab-case and a locale a short code, so neither contains this character.
const KEY_SEPARATOR = ":";

export interface PodcastLoaderOptions {
  /** `null` when the site is not configured for the API: an empty index / `null`, no network. */
  client: PublicClient | null;
  now?: () => number;
  ttlMs?: number;
  warn?: (message: string, error: unknown) => void;
}

export type PodcastIndexLoader = (
  locale: string,
) => Promise<PublicPodcastIndex>;
export type PodcastShowLoader = (
  slug: string,
  locale: string,
) => Promise<PublicPodcastShow | null>;

function emptyIndex(locale: string): PublicPodcastIndex {
  return { locale, shows: [] };
}

export function createPodcastIndexLoader(
  options: PodcastLoaderOptions,
): PodcastIndexLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicPodcastIndex>({
    load: (locale) => (client as PublicClient).getPodcasts(locale),
    fallback: emptyIndex,
    ttlMs,
    now,
    warn,
  });
  return function getPodcasts(locale) {
    if (!client) return Promise.resolve(emptyIndex(locale));
    return get(locale);
  };
}

export function createPodcastShowLoader(
  options: PodcastLoaderOptions,
): PodcastShowLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicPodcastShow | null>({
    load: (key) => {
      const separator = key.lastIndexOf(KEY_SEPARATOR);
      return (client as PublicClient).getPodcastShow(
        key.slice(0, separator),
        key.slice(separator + 1),
      );
    },
    // ponytail: a show 404s if the API is down before the first success
    fallback: () => null,
    ttlMs,
    now,
    warn,
  });
  return function getPodcastShow(slug, locale) {
    if (!client) return Promise.resolve(null);
    return get(`${slug}${KEY_SEPARATOR}${locale}`);
  };
}

let defaultIndexLoader: PodcastIndexLoader | null = null;
let defaultShowLoader: PodcastShowLoader | null = null;

function defaultOptions(): PodcastLoaderOptions {
  return {
    client: createPublicClientFromEnv(process.env),
    ttlMs: readCacheTtlMs(process.env),
  };
}

/**
 * The podcasts index in `locale`: the shows with at least one live episode. Server side only.
 * Never throws: an empty index when the API is down or unconfigured.
 */
export function getPodcasts(locale: string): Promise<PublicPodcastIndex> {
  // ponytail: builds its own env client, like getSermons.
  defaultIndexLoader ??= createPodcastIndexLoader(defaultOptions());
  return defaultIndexLoader(locale);
}

/**
 * A show by `slug` (the slug of any of its languages), in `locale`, with its live episodes.
 * Server side only. Never throws: `null` when it does not exist, has no live episodes, or the API
 * is down or unconfigured.
 */
export function getPodcastShow(
  slug: string,
  locale: string,
): Promise<PublicPodcastShow | null> {
  defaultShowLoader ??= createPodcastShowLoader(defaultOptions());
  return defaultShowLoader(slug, locale);
}
