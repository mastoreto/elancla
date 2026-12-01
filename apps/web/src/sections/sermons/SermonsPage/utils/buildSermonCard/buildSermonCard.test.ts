import { describe, expect, test } from 'bun:test';
import type { PublicSermonSummary } from '@ancla/content';
import { buildSermonCard } from './buildSermonCard';

const SERMON: PublicSermonSummary = {
  slug: 'el-amor-de-dios',
  title: 'El amor de Dios',
  summary: null,
  locale: 'es',
  preachedOn: '2026-03-15',
  videoId: 'abc123',
  durationSeconds: 3723,
  cover: { kind: 'thumbnail', url: 'https://example.test/t.jpg' },
  series: { slug: 'juan', title: 'El evangelio de Juan', order: 3 },
  preacher: { name: 'Pastor Ejemplo' },
  passages: [
    { book: 'John', chapter: 3, verseFrom: 16, chapterTo: null, verseTo: 18 },
    {
      book: 'John',
      chapter: 4,
      verseFrom: null,
      chapterTo: null,
      verseTo: null,
    },
    {
      book: 'Rom',
      chapter: 8,
      verseFrom: null,
      chapterTo: null,
      verseTo: null,
    },
  ],
  tags: [],
};
const CONTEXT = {
  lang: 'es',
  bookNames: { John: 'Juan', Rom: 'Romanos' },
};

describe('buildSermonCard', () => {
  test('formats duration and passages with the localized book names', () => {
    const card = buildSermonCard(SERMON, CONTEXT);
    expect(card.durationLabel).toBe('1:02:03');
    expect(card.passages).toEqual(['Juan 3:16-18', 'Juan 4', 'Romanos 8']);
  });

  test('lists each cited book once', () => {
    expect(buildSermonCard(SERMON, CONTEXT).bookCodes).toEqual(['John', 'Rom']);
  });

  test('keeps the series and the preacher for filtering', () => {
    const card = buildSermonCard(SERMON, CONTEXT);
    expect(card.seriesSlug).toBe('juan');
    expect(card.preacher).toBe('Pastor Ejemplo');
    expect(card.searchText).toContain('El evangelio de Juan');
    expect(card.searchText).toContain('Pastor Ejemplo');
    expect(card.searchText).toContain('Juan 3:16-18');
  });

  test('copes with a sermon without series, preacher, passages or duration', () => {
    const card = buildSermonCard(
      {
        ...SERMON,
        series: null,
        preacher: null,
        passages: [],
        durationSeconds: null,
        cover: null,
      },
      CONTEXT
    );
    expect(card.seriesSlug).toBeNull();
    expect(card.preacher).toBeNull();
    expect(card.passages).toEqual([]);
    expect(card.durationLabel).toBeNull();
    expect(card.searchText).toBe('El amor de Dios');
  });
});
