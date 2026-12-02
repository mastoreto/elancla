import { describe, expect, test } from 'bun:test';
import { buildPodcastMeta, getPodcastPath } from './buildPodcastMeta';

const SITE_URL = 'https://iglesia.example.org';
const show = {
  slug: 'voces',
  locale: 'es',
  alternates: { es: 'voces', en: 'voices' },
};

describe('getPodcastPath', () => {
  test('is the podcasts section plus the slug', () => {
    expect(getPodcastPath('voces')).toBe('/podcasts/voces');
  });
});

describe('buildPodcastMeta', () => {
  test('uses the slug of each language for hreflang, plus x-default', () => {
    const meta = buildPodcastMeta({ show, locale: 'es', siteUrl: SITE_URL });
    expect(meta.languageAlternates).toEqual([
      { hrefLang: 'es-UY', href: `${SITE_URL}/podcasts/voces` },
      { hrefLang: 'en-US', href: `${SITE_URL}/en/podcasts/voices` },
      { hrefLang: 'x-default', href: `${SITE_URL}/podcasts/voces` },
    ]);
  });

  test('is canonical in the language it was served in and indexable there', () => {
    const meta = buildPodcastMeta({ show, locale: 'es', siteUrl: SITE_URL });
    expect(meta.canonical).toBe(`${SITE_URL}/podcasts/voces`);
    expect(meta.noindex).toBe(false);
  });

  test('points at the real version and is not indexed when the API fell back', () => {
    const meta = buildPodcastMeta({ show, locale: 'pt', siteUrl: SITE_URL });
    expect(meta.canonical).toBe(`${SITE_URL}/podcasts/voces`);
    expect(meta.noindex).toBe(true);
  });
});
