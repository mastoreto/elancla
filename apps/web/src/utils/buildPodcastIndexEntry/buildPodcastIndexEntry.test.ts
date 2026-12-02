import { describe, expect, test } from 'bun:test';
import { buildPodcastIndexEntry } from './buildPodcastIndexEntry';

const summary = {
  slug: 'voces',
  name: 'Voces',
  description: 'Conversaciones',
};

describe('buildPodcastIndexEntry', () => {
  test('lists the show in each language with its own slug and the newest episode date', () => {
    const entry = buildPodcastIndexEntry(summary, {
      alternates: { es: 'voces', en: 'voices', xx: 'ignored' },
      episodes: [{ publishedOn: '2026-11-22' }, { publishedOn: '2026-10-01' }],
    });
    expect(entry.path).toBe('/podcasts/voces');
    expect(entry.locales).toEqual(['es', 'en']);
    expect(entry.localizedPaths).toEqual({
      es: '/podcasts/voces',
      en: '/podcasts/voices',
    });
    expect(entry.lastmod).toBe('2026-11-22');
    expect(entry.kind).toBe('podcast');
  });

  test('falls back to the default language and no date without detail', () => {
    const entry = buildPodcastIndexEntry(summary, null);
    expect(entry.locales).toEqual(['es']);
    expect('lastmod' in entry).toBe(false);
    expect(entry.description).toBe('Conversaciones');
  });
});
