// @ancla/content/site — site configuration for the public site.
// getSiteConfig() reads the public API (`/api/public/v1/:churchSlug/settings`) with a site key and
// keeps it in memory for a minute. If the API is down it serves the last good value, and before
// the first success SITE_FALLBACK (the historical values of seo.ts): the site never goes down
// with the API. iEkklesia (admin) writes; the web only reads.

import {
  type HomeActivityDto,
  type PublicSiteSettingsDto,
  type ServiceTimeDto,
  SITE_SECTION_KEYS,
  type SiteSectionKey,
  type SiteSectionStatus,
} from "@ancla/contracts";
import { createCachedLoader } from "./cachedLoader";
import { createPublicClient, type PublicClient } from "./publicClient";

export { SITE_SECTION_KEYS };
export type ServiceTime = ServiceTimeDto;
export type HomeActivity = HomeActivityDto;
export type { SiteSectionKey, SiteSectionStatus };

export type SiteLocale = "es" | "pt" | "en";
export type SiteStatus = "online" | "maintenance" | "closed";

export interface SiteSocial {
  youtube?: string;
  instagram?: string;
  facebook?: string;
  twitter?: string;
  spotify?: string;
  linkedin?: string;
  website?: string;
}

export interface SiteConfig {
  url: string;
  name: string;
  shortName: string;
  locale: string;
  lang: string;
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  defaultImage: string;
  themeColor: string;
  twitter: string;
  address: {
    street: string;
    city: string;
    region: string;
    country: string;
    postalCode: string;
  };
  geo: { latitude: number; longitude: number };
  contactEmail: string;
  founded: string;
  /** IANA time zone of the church; every hour of the site is in it. */
  timezone: string;
  serviceTimes: ServiceTime[];
  /** Activities marked "show on home" in iEkklesia, in week order. */
  homeActivities: HomeActivity[];
  /** Status of each public section; every key is always present. */
  sections: Record<SiteSectionKey, SiteSectionStatus>;
  /** Default meta description written in iEkklesia (null: use `defaultDescription`). */
  seoDescription: string | null;
  /** Google Business / Maps profile URL; when absent the schema uses a coordinates link. */
  mapUrl?: string;
  status: SiteStatus;
  social: SiteSocial;
  /** The summer challenge (D-61) while an edition is active and its site has an address. */
  challenge: SiteChallengeLink | null;
}

export interface SiteChallengeLink {
  title: string;
  year: number;
  url: string;
}

// Valores por defecto (copia de los valores históricos de apps/web/src/utils/seo.ts).
export const SITE_FALLBACK: SiteConfig = {
  url: "https://elancla.uy",
  name: "Iglesia Bautista El Ancla",
  shortName: "El Ancla",
  locale: "es_UY",
  lang: "es-UY",
  defaultTitle: "Iglesia Bautista El Ancla",
  titleTemplate: "%s | Iglesia Bautista El Ancla",
  defaultDescription:
    "Iglesia Bautista El Ancla en Montevideo: una comunidad cristiana centrada en el evangelio. Reflexiones, ministerios y vida en comunidad.",
  defaultImage: "/images/og-default.jpg",
  themeColor: "#ff2e34",
  twitter: "@iglesiaelancla",
  address: {
    street: "Av. Luis A. de Herrera 3101, esq. Juan Arrieta",
    city: "Montevideo",
    region: "Montevideo",
    country: "UY",
    postalCode: "11600",
  },
  geo: { latitude: -34.872968, longitude: -56.161429 },
  contactEmail: "contacto@elancla.uy",
  founded: "1997",
  timezone: "America/Montevideo",
  serviceTimes: [
    { kind: "worship", weekday: 0, start: "11:15", end: "13:00" },
    { kind: "bibleSchool", weekday: 0, start: "10:00", end: null },
  ],
  // Same two as the service times: what the home listed before the activities were configurable.
  homeActivities: [
    {
      kind: "bibleSchool",
      weekday: 0,
      start: "10:00",
      end: null,
      title: "Escuela bíblica",
    },
    {
      kind: "worship",
      weekday: 0,
      start: "11:15",
      end: "13:00",
      title: "Culto",
    },
  ],
  sections: {
    blog: "active",
    calendar: "active",
    sermons: "active",
    podcasts: "active",
    ministries: "active",
    visit: "active",
    // Without the API there is nothing to subscribe to: the newsletter stays hidden.
    newsletter: "outOfService",
  },
  seoDescription: null,
  status: "online",
  challenge: null,
  social: {
    youtube: "https://youtube.com/@iglesiaelanclauy",
    instagram: "https://www.instagram.com/iglesiaelancla",
    facebook: "https://www.facebook.com/iglesiabautistaelancla",
  },
};

const CACHE_TTL_MS = 60_000;

/** Fields the API does not send (null) keep the fallback value. */
export function toSiteConfig(settings: PublicSiteSettingsDto): SiteConfig {
  const { address, geo, social } = settings;
  return {
    ...SITE_FALLBACK,
    url: settings.url || SITE_FALLBACK.url,
    name: settings.name || SITE_FALLBACK.name,
    shortName: settings.shortName ?? SITE_FALLBACK.shortName,
    themeColor: settings.themeColor ?? SITE_FALLBACK.themeColor,
    contactEmail: settings.contactEmail ?? SITE_FALLBACK.contactEmail,
    founded: settings.founded ?? SITE_FALLBACK.founded,
    timezone: settings.timezone || SITE_FALLBACK.timezone,
    serviceTimes: settings.serviceTimes,
    homeActivities: settings.homeActivities,
    sections: settings.sections,
    seoDescription: settings.seoDescription,
    status: settings.status,
    challenge: settings.challenge,
    address: {
      street: address.street ?? SITE_FALLBACK.address.street,
      city: address.city ?? SITE_FALLBACK.address.city,
      region: address.region ?? SITE_FALLBACK.address.region,
      country: address.country ?? SITE_FALLBACK.address.country,
      postalCode: address.postalCode ?? SITE_FALLBACK.address.postalCode,
    },
    geo: geo ?? SITE_FALLBACK.geo,
    social: {
      youtube: social.youtube ?? SITE_FALLBACK.social.youtube,
      instagram: social.instagram ?? SITE_FALLBACK.social.instagram,
      facebook: social.facebook ?? SITE_FALLBACK.social.facebook,
      twitter: social.twitter ?? SITE_FALLBACK.social.twitter,
      spotify: social.spotify ?? SITE_FALLBACK.social.spotify,
      linkedin: social.linkedin ?? SITE_FALLBACK.social.linkedin,
      website: social.website ?? SITE_FALLBACK.social.website,
    },
  };
}

export interface SiteConfigLoaderOptions {
  /** `null` when the site is not configured for the API: the fallback is served, no network. */
  client: PublicClient | null;
  now?: () => number;
  ttlMs?: number;
  warn?: (message: string, error: unknown) => void;
}

/**
 * Builds the cached reader behind `getSiteConfig`, keyed by locale (`undefined` is the church
 * default). See `createCachedLoader` for the window and last-known-good semantics.
 */
export function createSiteConfigLoader(
  options: SiteConfigLoaderOptions,
): (locale?: string) => Promise<SiteConfig> {
  const { client, now, ttlMs = CACHE_TTL_MS, warn } = options;
  const get = createCachedLoader<SiteConfig>({
    load: async (key) =>
      toSiteConfig(
        await (client as PublicClient).getSettings(key || undefined),
      ),
    fallback: () => SITE_FALLBACK,
    ttlMs,
    now,
    warn,
  });
  return function getSiteConfig(locale?: string): Promise<SiteConfig> {
    // No client: nothing to fetch, the fallback needs no cache either.
    if (!client) return Promise.resolve(SITE_FALLBACK);
    return get(locale ?? "");
  };
}

export const SITE_ENV_VARS = [
  "API_URL",
  "SITE_API_KEY",
  "SITE_CHURCH_SLUG",
] as const;

export const SITE_KEY_SETUP_COMMAND =
  'bun run --filter @ancla/api site-key:create -- --name "web local" --write-env';

/**
 * `null` unless the three variables are set: a site without them just uses the fallback. The
 * fallback is silent from the visitor's side, so `warn` names what is missing and how to fix it
 * (otherwise a status change made in iEkklesia seems to "do nothing").
 */
export function createPublicClientFromEnv(
  env: Readonly<Record<string, string | undefined>>,
  warn: (message: string) => void = (message) => console.warn(message),
): PublicClient | null {
  const missing = SITE_ENV_VARS.filter((name) => !env[name]);
  if (missing.length > 0) {
    warn(
      `[@ancla/content] ${missing.join(", ")} not set: the site serves its built-in defaults and ` +
        `ignores iEkklesia (status, contact, hours). Create a key with: ${SITE_KEY_SETUP_COMMAND}`,
    );
    return null;
  }
  return createPublicClient({
    baseUrl: env.API_URL as string,
    apiKey: env.SITE_API_KEY as string,
    churchSlug: env.SITE_CHURCH_SLUG as string,
  });
}

export const CHALLENGE_ENV_VARS = [
  "API_URL",
  "CHALLENGE_SITE_API_KEY",
  "SITE_CHURCH_SLUG",
] as const;

/**
 * The client of the summer challenge site (D-60): it has its own key, which only reads the
 * challenge routes. `null` (with a warning) unless its three variables are set.
 */
export function createChallengeClientFromEnv(
  env: Readonly<Record<string, string | undefined>>,
  warn: (message: string) => void = (message) => console.warn(message),
): PublicClient | null {
  const missing = CHALLENGE_ENV_VARS.filter((name) => !env[name]);
  if (missing.length > 0) {
    warn(
      `[@ancla/content] ${missing.join(", ")} not set: the challenge site shows no edition. ` +
        'Create a key with: bun run --filter @ancla/api site-key:create -- --name "desafio local" --site challenge --write-env',
    );
    return null;
  }
  return createPublicClient({
    baseUrl: env.API_URL as string,
    apiKey: env.CHALLENGE_SITE_API_KEY as string,
    churchSlug: env.SITE_CHURCH_SLUG as string,
  });
}

/** `SITE_CONFIG_TTL_MS` (positive integer) shortens the cache, e.g. for E2E; invalid means default. */
export function readCacheTtlMs(
  env: Readonly<Record<string, string | undefined>>,
): number {
  const parsed = Number(env.SITE_CONFIG_TTL_MS);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : CACHE_TTL_MS;
}

let defaultLoader: ((locale?: string) => Promise<SiteConfig>) | null = null;

/**
 * Site configuration merged over SITE_FALLBACK. Fields the API does not provide (lang, title
 * templates, twitter handle, default image) keep the default value. Server side only: it reads
 * `API_URL`, `SITE_API_KEY` and `SITE_CHURCH_SLUG` (and optionally `SITE_CONFIG_TTL_MS`) from
 * the environment; when the first three are missing it warns once per process.
 */
export function getSiteConfig(locale?: string): Promise<SiteConfig> {
  defaultLoader ??= createSiteConfigLoader({
    client: createPublicClientFromEnv(process.env),
    ttlMs: readCacheTtlMs(process.env),
  });
  return defaultLoader(locale);
}
