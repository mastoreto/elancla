import { describe, expect, test } from 'bun:test';
import type { BibleBlock } from '@ancla/content/bibleText';
import { passageVersesIn, trimQuotes, verseText } from './bibleVerses';

const BLOCKS: BibleBlock[] = [
  {
    kind: 'paragraph',
    spans: [
      { text: '1', verse: 1 },
      { text: 'En el principio ' },
      { text: 'creó Dios', smallCaps: true },
      { text: '2', verse: 2 },
      { text: 'La tierra' },
    ],
  },
  { kind: 'poetry', spans: [{ text: 'estaba desordenada.' }] },
];

describe('verseText', () => {
  test('joins the spans of a verse, across blocks', () => {
    expect(verseText(BLOCKS, 1)).toBe('En el principio creó Dios');
    expect(verseText(BLOCKS, 2)).toBe('La tierra estaba desordenada.');
  });

  test('is empty for a verse the chapter does not have', () => {
    expect(verseText(BLOCKS, 9)).toBe('');
  });
});

describe('passageVersesIn', () => {
  test('a range inside one chapter', () => {
    expect(
      passageVersesIn({ chapter: 11, verseFrom: 28, verseTo: 30 }, 11)
    ).toEqual({
      from: 28,
      to: 30,
    });
  });

  test('a single verse and a whole chapter', () => {
    expect(passageVersesIn({ chapter: 3, verseFrom: 16 }, 3)).toEqual({
      from: 16,
      to: 16,
    });
    expect(passageVersesIn({ chapter: 1 }, 1)).toEqual({ from: 1, to: null });
  });

  test('a passage that crosses chapters', () => {
    const passage = { chapter: 3, verseFrom: 16, chapterTo: 4, verseTo: 2 };
    expect(passageVersesIn(passage, 3)).toEqual({ from: 16, to: null });
    expect(passageVersesIn(passage, 4)).toEqual({ from: 1, to: 2 });
    expect(passageVersesIn(passage, 5)).toBeNull();
  });
});

describe('trimQuotes', () => {
  test('drops the quotation marks at the edges only', () => {
    expect(trimQuotes('»Ustedes son la sal «de la tierra».')).toBe(
      'Ustedes son la sal «de la tierra».'
    );
  });
});
