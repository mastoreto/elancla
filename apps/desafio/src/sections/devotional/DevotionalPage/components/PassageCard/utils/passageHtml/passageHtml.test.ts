import { describe, expect, test } from 'bun:test';
import type { BibleBlock } from '@ancla/content/bibleText';
import { passageHtml } from './passageHtml';

const chapterOf = (first: number): BibleBlock[] => [
  {
    kind: 'paragraph',
    spans: [
      { text: String(first), verse: first },
      { text: `uno ${first}` },
      { text: String(first + 1), verse: first + 1 },
      { text: `dos ${first + 1}` },
    ],
  },
];
const label = (chapter: number): string => `Capítulo ${chapter}`;

describe('passageHtml', () => {
  test('only the verses of the passage, without a chapter name for one chapter', () => {
    const html = passageHtml(
      { chapter: 1, verseFrom: 2, verseTo: 2 },
      [{ chapter: 1, blocks: chapterOf(1) }],
      label
    );
    expect(html).toContain('dos 2');
    expect(html).not.toContain('uno 1');
    expect(html).not.toContain('Capítulo');
  });

  test('names each chapter of a passage across chapters', () => {
    const html = passageHtml(
      { chapter: 1, chapterTo: 2 },
      [
        { chapter: 1, blocks: chapterOf(1) },
        { chapter: 2, blocks: chapterOf(1) },
      ],
      label
    );
    expect(html).toContain('Capítulo 1');
    expect(html).toContain('Capítulo 2');
  });
});
