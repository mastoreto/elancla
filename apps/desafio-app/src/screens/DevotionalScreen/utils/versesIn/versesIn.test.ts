import { expect, test } from 'bun:test';
import { versesIn } from './versesIn';

test('the verses of each chapter a passage covers', () => {
  expect(versesIn({ book: 'Eph', chapter: 1 }, 1)).toEqual([1, 999]);
  expect(
    versesIn({ book: 'Eph', chapter: 2, verseFrom: 1, verseTo: 9 }, 2)
  ).toEqual([1, 9]);
  expect(versesIn({ book: 'Eph', chapter: 4, verseFrom: 1 }, 4)).toEqual([
    1, 1,
  ]);
  const span = {
    book: 'Eph',
    chapter: 3,
    verseFrom: 14,
    chapterTo: 4,
    verseTo: 6,
  } as const;
  expect(versesIn(span, 3)).toEqual([14, 999]);
  expect(versesIn(span, 4)).toEqual([1, 6]);
});
