import type { PublicPodcastShow } from '@ancla/content';
import {
  defaultLocale,
  isLocale,
  type Locale,
  localeMeta,
  locales,
} from 'src/i18n/config';
import { localizePath } from 'src/i18n/utils';

export const PODCASTS_PATH = '/podcasts';

export interface PodcastMeta {
  canonical: string;
  noindex: boolean;
  languageAlternates: { hrefLang: string; href: string }[];
}

interface Input {
  show: Pick<PublicPodcastShow, 'slug' | 'locale' | 'alternates'>;
  /** Language the visitor asked for (the URL prefix). */
  locale: Locale;
  siteUrl: string;
}

/** Locale-free path of a show page. */
export function getPodcastPath(slug: string): string {
  return `${PODCASTS_PATH}/${slug}`;
}

/**
 * SEO of a show. Its slug changes per language, so hreflang comes from the API's `alternates`.
 * When the API fell back to another language, the canonical points at the version that really
 * has that content and the copy is not indexed.
 */
export function buildPodcastMeta({
  show,
  locale,
  siteUrl,
}: Input): PodcastMeta {
  const served = isLocale(show.locale) ? show.locale : defaultLocale;
  const urlOf = (slug: string, language: Locale): string =>
    new URL(localizePath(getPodcastPath(slug), language), siteUrl).toString();

  const languageAlternates = locales.flatMap((language) => {
    const slug = show.alternates[language];
    return slug
      ? [
          {
            hrefLang: localeMeta[language].hreflang,
            href: urlOf(slug, language),
          },
        ]
      : [];
  });
  const defaultSlug = show.alternates[defaultLocale];
  if (defaultSlug) {
    languageAlternates.push({
      hrefLang: 'x-default',
      href: urlOf(defaultSlug, defaultLocale),
    });
  }

  return {
    canonical: urlOf(show.slug, served),
    noindex: served !== locale,
    languageAlternates,
  };
}
