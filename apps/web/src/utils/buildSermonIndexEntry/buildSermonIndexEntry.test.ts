import { describe, expect, test } from 'bun:test';
import { buildSermonIndexEntry } from './buildSermonIndexEntry';

const summary = {
  slug: 'la-gracia',
  title: 'La gracia',
  summary: 'Sobre la gracia',
  preachedOn: '2026-11-22',
};

describe('buildSermonIndexEntry', () => {
  test('lists the sermon in each language with its own slug', () => {
    const entry = buildSermonIndexEntry(summary, {
      alternates: { es: 'la-gracia', en: 'grace', xx: 'ignored' },
      modifiedAt: '2026-11-23T10:00:00.000Z',
      seoDescription: 'For search',
    });
    expect(entry.path).toBe('/sermones/la-gracia');
    expect(entry.locales).toEqual(['es', 'en']);
    expect(entry.localizedPaths).toEqual({
      es: '/sermones/la-gracia',
      en: '/sermones/grace',
    });
    expect(entry.lastmod).toBe('2026-11-23');
    expect(entry.description).toBe('For search');
    expect(entry.kind).toBe('sermon');
  });

  test('falls back to the default language and the preached day without detail', () => {
    const entry = buildSermonIndexEntry(summary, null);
    expect(entry.locales).toEqual(['es']);
    expect(entry.lastmod).toBe('2026-11-22');
    expect(entry.description).toBe('Sobre la gracia');
  });
});
