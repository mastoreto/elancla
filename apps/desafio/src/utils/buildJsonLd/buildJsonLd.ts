import type { PublicChallenge, PublicDevotional } from '@ancla/content';

/** The home as a list of the edition's published devotionals. */
export function buildHomeJsonLd(
  challenge: PublicChallenge,
  url: (path: string) => string,
  path: (slug: string) => string
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: challenge.edition?.title,
    itemListElement: challenge.devotionals
      .filter((devotional) => devotional.slug !== null)
      .map((devotional, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: url(path(devotional.slug as string)),
        name: devotional.title,
      })),
  };
}

/** A devotional as an article of the edition, written by its author. */
export function buildDevotionalJsonLd(
  devotional: PublicDevotional,
  canonical: string,
  churchName: string
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: devotional.title,
    datePublished: devotional.publishAt,
    inLanguage: devotional.locale,
    url: canonical,
    author: { '@type': 'Person', name: devotional.author.name },
    publisher: { '@type': 'Organization', name: churchName },
    isPartOf: { '@type': 'CreativeWorkSeries', name: devotional.edition.title },
  };
}
