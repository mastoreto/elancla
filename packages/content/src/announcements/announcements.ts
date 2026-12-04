// getAnnouncements(locale): the announcements that are live and current now, from the public API.
// Same contract as the podcasts: cached, last known good when the API fails; `[]` before the first
// success or when the site is not configured for the API (no announcement is the safe answer).

import type {
  PublicAnnouncementButtonDto,
  PublicAnnouncementDto,
  PublicAnnouncementsDto,
} from "@ancla/contracts";
import { createCachedLoader } from "../cachedLoader";
import type { PublicClient } from "../publicClient";
import { createPublicClientFromEnv, readCacheTtlMs } from "../site";

export type PublicAnnouncement = PublicAnnouncementDto;
export type PublicAnnouncementButton = PublicAnnouncementButtonDto;
export type PublicAnnouncements = PublicAnnouncementsDto;

const CACHE_TTL_MS = 60_000;

export interface AnnouncementsLoaderOptions {
  /** `null` when the site is not configured for the API: no announcements, no network. */
  client: PublicClient | null;
  now?: () => number;
  ttlMs?: number;
  warn?: (message: string, error: unknown) => void;
}

export type AnnouncementsLoader = (
  locale: string,
) => Promise<PublicAnnouncement[]>;

const NO_ANNOUNCEMENTS: PublicAnnouncement[] = [];

export function createAnnouncementsLoader(
  options: AnnouncementsLoaderOptions,
): AnnouncementsLoader {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<PublicAnnouncement[]>({
    load: async (locale) =>
      (await (client as PublicClient).getAnnouncements(locale)).announcements,
    fallback: () => NO_ANNOUNCEMENTS,
    ttlMs,
    now,
    warn,
  });
  return function getAnnouncements(locale) {
    if (!client) return Promise.resolve(NO_ANNOUNCEMENTS);
    return get(locale);
  };
}

let defaultLoader: AnnouncementsLoader | null = null;

/**
 * The announcements live and current now, in `locale`, most important first. Server side only.
 * Never throws: `[]` when the API is down or unconfigured.
 */
export function getAnnouncements(
  locale: string,
): Promise<PublicAnnouncement[]> {
  // ponytail: builds its own env client, like getPodcasts.
  defaultLoader ??= createAnnouncementsLoader({
    client: createPublicClientFromEnv(process.env),
    ttlMs: readCacheTtlMs(process.env),
  });
  return defaultLoader(locale);
}
