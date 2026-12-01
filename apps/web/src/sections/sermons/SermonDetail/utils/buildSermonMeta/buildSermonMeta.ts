import type { PublicSermon } from '@ancla/content';
import {
  defaultLocale,
  isLocale,
  type Locale,
  localeMeta,
  locales,
} from 'src/i18n/config';
import { localizePath } from 'src/i18n/utils';

export const SERMONS_PATH = '/sermones';

export interface SermonMeta {
  canonical: string;
  noindex: boolean;
  languageAlternates: { hrefLang: string; href: string }[];
}

interface Input {
  sermon: Pick<PublicSermon, 'slug' | 'locale' | 'alternates'>;
  /** Language the visitor asked for (the URL prefix). */
  locale: Locale;
  siteUrl: string;
}

/** Locale-free path of a sermon page. */
export function getSermonPath(slug: string): string {
  return `${SERMONS_PATH}/${slug}`;
}

/**
 * SEO of a sermon. Its slug changes per language, so hreflang comes from the API's `alternates`.
 * When the API fell back to another language, the canonical points at the version that really
 * has that content and the copy is not indexed.
 */
export function buildSermonMeta({
  sermon,
  locale,
  siteUrl,
}: Input): SermonMeta {
  const served = isLocale(sermon.locale) ? sermon.locale : defaultLocale;
  const urlOf = (slug: string, language: Locale): string =>
    new URL(localizePath(getSermonPath(slug), language), siteUrl).toString();

  const languageAlternates = locales.flatMap((language) => {
    const slug = sermon.alternates[language];
    return slug
      ? [
          {
            hrefLang: localeMeta[language].hreflang,
            href: urlOf(slug, language),
          },
        ]
      : [];
  });
  const defaultSlug = sermon.alternates[defaultLocale];
  if (defaultSlug) {
    languageAlternates.push({
      hrefLang: 'x-default',
      href: urlOf(defaultSlug, defaultLocale),
    });
  }

  return {
    canonical: urlOf(sermon.slug, served),
    noindex: served !== locale,
    languageAlternates,
  };
}
