import type { PublicSermon, PublicSermonSummary } from '@ancla/content';
import type { SiteIndexEntry } from 'src/data/siteIndex';
import { defaultLocale, isLocale, type Locale, locales } from 'src/i18n/config';

const SERMONS_ROOT = '/sermones';
const DATE_LENGTH = 'YYYY-MM-DD'.length;

/**
 * The sitemap entry of a sermon. `summary` is the default-language list item; `detail` (when the
 * API still has it) adds the slug of every other language and the last publication date. Without
 * `detail` the sermon is listed in the default language only.
 */
export function buildSermonIndexEntry(
  summary: Pick<
    PublicSermonSummary,
    'slug' | 'title' | 'summary' | 'preachedOn'
  >,
  detail: Pick<
    PublicSermon,
    'alternates' | 'modifiedAt' | 'seoDescription'
  > | null
): SiteIndexEntry {
  const pathOf = (slug: string): string => `${SERMONS_ROOT}/${slug}`;
  const localizedPaths: Partial<Record<Locale, string>> = {
    [defaultLocale]: pathOf(summary.slug),
  };
  for (const [locale, slug] of Object.entries(detail?.alternates ?? {})) {
    if (isLocale(locale)) localizedPaths[locale] = pathOf(slug);
  }
  return {
    path: pathOf(summary.slug),
    // The last published revision when the API sends it, else the day it was preached.
    lastmod: (detail?.modifiedAt ?? summary.preachedOn).slice(0, DATE_LENGTH),
    locales: locales.filter((locale) => localizedPaths[locale]),
    localizedPaths,
    title: summary.title,
    description: detail?.seoDescription ?? summary.summary ?? undefined,
    kind: 'sermon',
  };
}
