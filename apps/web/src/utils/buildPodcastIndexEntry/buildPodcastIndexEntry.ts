import type {
  PublicPodcastEpisode,
  PublicPodcastShow,
  PublicPodcastShowSummary,
} from '@ancla/content';
import type { SiteIndexEntry } from 'src/data/siteIndex';
import { defaultLocale, isLocale, type Locale, locales } from 'src/i18n/config';

const PODCASTS_ROOT = '/podcasts';

/**
 * The sitemap entry of a show. `summary` is the default-language list item; `detail` (when the
 * API still has it) adds the slug of every other language and the date of the newest episode,
 * the last time the page really changed. Without `detail` the show is listed in the default
 * language only and with no date.
 */
export function buildPodcastIndexEntry(
  summary: Pick<PublicPodcastShowSummary, 'slug' | 'name' | 'description'>,
  detail: {
    alternates: PublicPodcastShow['alternates'];
    episodes: Pick<PublicPodcastEpisode, 'publishedOn'>[];
  } | null
): SiteIndexEntry {
  const pathOf = (slug: string): string => `${PODCASTS_ROOT}/${slug}`;
  const localizedPaths: Partial<Record<Locale, string>> = {
    [defaultLocale]: pathOf(summary.slug),
  };
  for (const [locale, slug] of Object.entries(detail?.alternates ?? {})) {
    if (isLocale(locale)) localizedPaths[locale] = pathOf(slug);
  }
  // Episodes come newest first.
  const newest = detail?.episodes[0]?.publishedOn;
  return {
    path: pathOf(summary.slug),
    ...(newest && { lastmod: newest }),
    locales: locales.filter((locale) => localizedPaths[locale]),
    localizedPaths,
    title: summary.name,
    description: summary.description ?? undefined,
    kind: 'podcast',
  };
}
