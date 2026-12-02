// getSermons(locale), getSermon(slug, locale) and getLive(): the sermons from the public API. The
// reads have the same contract as the blog: cached, last known good when the API fails; the index
// is empty before the first success, a sermon falls back to `null` (the web answers 404) and the
// live status to "not live". A real 404 is a successful answer, so it is cached as `null`. The
// live status moves faster than content, so it has its own window.

import type {
  PublicLiveDto,
  PublicSermonAttachmentDto,
  PublicSermonBookCountDto,
  PublicSermonCoverDto,
  PublicSermonDto,
  PublicSermonIndexDto,
  PublicSermonPassageDto,
  PublicSermonPreacherCountDto,
  PublicSermonPreacherDto,
  PublicSermonSeriesDto,
  PublicSermonSeriesRefDto,
  PublicSermonSummaryDto,
} from "@ancla/contracts";
import { createCachedLoader } from "../cachedLoader";
import type { PublicClient } from "../publicClient";
import { createPublicClientFromEnv, readCacheTtlMs } from "../site";

export type PublicSermonIndex = PublicSermonIndexDto;
export type PublicSermon = PublicSermonDto;
export type PublicSermonSummary = PublicSermonSummaryDto;
export type PublicSermonCover = PublicSermonCoverDto;
export type PublicSermonPassage = PublicSermonPassageDto;
export type PublicSermonPreacher = PublicSermonPreacherDto;
export type PublicSermonSeriesRef = PublicSermonSeriesRefDto;
export type PublicSermonSeries = PublicSermonSeriesDto;
export type PublicSermonPreacherCount = PublicSermonPreacherCountDto;
export type PublicSermonBookCount = PublicSermonBookCountDto;
export type PublicSermonAttachment = PublicSermonAttachmentDto;
export type PublicLive = PublicLiveDto;

const CACHE_TTL_MS = 60_000;
const LIVE_CACHE_TTL_MS = 60_000;
// The live status has one value per church, so a constant key.
const LIVE_KEY = "live";
// A slug is kebab-case and a locale a short code, so neither contains this character.
const KEY_SEPARATOR = ":";

export interface SermonLoaderOptions {
  /** `null` when the site is not configured for the API: an empty index / `null` / not live, no network. */
  client: PublicClient | null;
  now?: () => number;
  ttlMs?: number;
  warn?: (message: string, error: unknown) => void;
}

export type SermonIndexLoader = (locale: string) => Promise<PublicSermonIndex>;
export type SermonLoader = (
  slug: string,
  locale: string,
) => Promise<PublicSermon | null>;
export type LiveLoader = () => Promise<PublicLive>;

const NOT_LIVE: PublicLive = { live: false };

function emptyIndex(locale: string): PublicSermonIndex {
  return {
    locale,
    sermons: [],
    featured: null,
    series: [],
    preachers: [],
    books: [],
  };
}

export function createSermonIndexLoader(
  options: SermonLoaderOptions,
): SermonIndexLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicSermonIndex>({
    load: (locale) => (client as PublicClient).getSermons(locale),
    fallback: emptyIndex,
    ttlMs,
    now,
    warn,
  });
  return function getSermons(locale) {
    if (!client) return Promise.resolve(emptyIndex(locale));
    return get(locale);
  };
}

export function createSermonLoader(options: SermonLoaderOptions): SermonLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicSermon | null>({
    load: (key) => {
      const separator = key.lastIndexOf(KEY_SEPARATOR);
      return (client as PublicClient).getSermon(
        key.slice(0, separator),
        key.slice(separator + 1),
      );
    },
    // ponytail: a sermon 404s if the API is down before the first success
    fallback: () => null,
    ttlMs,
    now,
    warn,
  });
  return function getSermon(slug, locale) {
    if (!client) return Promise.resolve(null);
    return get(`${slug}${KEY_SEPARATOR}${locale}`);
  };
}

export function createLiveLoader(options: SermonLoaderOptions): LiveLoader {
  const { client, now, ttlMs = LIVE_CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicLive>({
    load: () => (client as PublicClient).getLive(),
    fallback: () => NOT_LIVE,
    ttlMs,
    now,
    warn,
  });
  return function getLive() {
    if (!client) return Promise.resolve(NOT_LIVE);
    return get(LIVE_KEY);
  };
}

let defaultIndexLoader: SermonIndexLoader | null = null;
let defaultSermonLoader: SermonLoader | null = null;
let defaultLiveLoader: LiveLoader | null = null;

function defaultOptions(): SermonLoaderOptions {
  return {
    client: createPublicClientFromEnv(process.env),
    ttlMs: readCacheTtlMs(process.env),
  };
}

/**
 * The sermons index in `locale`: sermons, featured, series, preachers and cited books. Server side
 * only. Never throws: an empty index when the API is down or unconfigured.
 */
export function getSermons(locale: string): Promise<PublicSermonIndex> {
  // ponytail: builds its own env client, like getBlogIndex.
  defaultIndexLoader ??= createSermonIndexLoader(defaultOptions());
  return defaultIndexLoader(locale);
}

/**
 * A published sermon by `slug` (the slug of any of its languages), in `locale`. Server side only.
 * Never throws: `null` when it does not exist, is paused, or the API is down or unconfigured.
 */
export function getSermon(
  slug: string,
  locale: string,
): Promise<PublicSermon | null> {
  defaultSermonLoader ??= createSermonLoader(defaultOptions());
  return defaultSermonLoader(slug, locale);
}

/**
 * Whether the channel is streaming right now. Server side only. Never throws: "not live" when the
 * API is down or unconfigured. Fixed 60 s window, not the env one: it is not site content.
 */
export function getLive(): Promise<PublicLive> {
  defaultLiveLoader ??= createLiveLoader({
    client: createPublicClientFromEnv(process.env),
  });
  return defaultLiveLoader();
}
