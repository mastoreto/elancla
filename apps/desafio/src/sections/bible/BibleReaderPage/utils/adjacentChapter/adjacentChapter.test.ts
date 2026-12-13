import { describe, expect, test } from 'bun:test';
import { adjacentChapter } from './adjacentChapter';

const BOOKS = [
  { code: 'Mal', chapters: 4 },
  { code: 'Matt', chapters: 28 },
];

describe('adjacentChapter', () => {
  test('moves inside a book', () => {
    expect(adjacentChapter(BOOKS, { book: 'Matt', chapter: 11 }, 1)).toEqual({
      book: 'Matt',
      chapter: 12,
    });
  });

  test('crosses into the neighbouring book', () => {
    expect(adjacentChapter(BOOKS, { book: 'Matt', chapter: 1 }, -1)).toEqual({
      book: 'Mal',
      chapter: 4,
    });
    expect(adjacentChapter(BOOKS, { book: 'Mal', chapter: 4 }, 1)).toEqual({
      book: 'Matt',
      chapter: 1,
    });
  });

  test('stops at both ends', () => {
    expect(adjacentChapter(BOOKS, { book: 'Mal', chapter: 1 }, -1)).toBeNull();
    expect(adjacentChapter(BOOKS, { book: 'Matt', chapter: 28 }, 1)).toBeNull();
  });
});
