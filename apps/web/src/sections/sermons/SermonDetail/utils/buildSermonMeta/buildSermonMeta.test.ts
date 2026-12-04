import { describe, expect, test } from 'bun:test';
import { buildSermonMeta, getSermonPath } from './buildSermonMeta';

const SITE_URL = 'https://iglesia.example.org';
const sermon = {
  slug: 'la-gracia',
  locale: 'es',
  alternates: { es: 'la-gracia', en: 'grace' },
};

describe('getSermonPath', () => {
  test('is the sermons section plus the slug', () => {
    expect(getSermonPath('la-gracia')).toBe('/sermones/la-gracia');
  });
});

describe('buildSermonMeta', () => {
  test('uses the slug of each language for hreflang, plus x-default', () => {
    const meta = buildSermonMeta({ sermon, locale: 'es', siteUrl: SITE_URL });
    expect(meta.languageAlternates).toEqual([
      { hrefLang: 'es-UY', href: `${SITE_URL}/sermones/la-gracia` },
      { hrefLang: 'en-US', href: `${SITE_URL}/en/sermones/grace` },
      { hrefLang: 'x-default', href: `${SITE_URL}/sermones/la-gracia` },
    ]);
  });

  test('is canonical in the language it was served in and indexable there', () => {
    const meta = buildSermonMeta({ sermon, locale: 'es', siteUrl: SITE_URL });
    expect(meta.canonical).toBe(`${SITE_URL}/sermones/la-gracia`);
    expect(meta.noindex).toBe(false);
  });

  test('points at the real version and is not indexed when the API fell back', () => {
    const meta = buildSermonMeta({ sermon, locale: 'pt', siteUrl: SITE_URL });
    expect(meta.canonical).toBe(`${SITE_URL}/sermones/la-gracia`);
    expect(meta.noindex).toBe(true);
  });

  test('has no x-default without a default-language version', () => {
    const meta = buildSermonMeta({
      sermon: { slug: 'grace', locale: 'en', alternates: { en: 'grace' } },
      locale: 'en',
      siteUrl: SITE_URL,
    });
    expect(meta.languageAlternates).toEqual([
      { hrefLang: 'en-US', href: `${SITE_URL}/en/sermones/grace` },
    ]);
  });
});
