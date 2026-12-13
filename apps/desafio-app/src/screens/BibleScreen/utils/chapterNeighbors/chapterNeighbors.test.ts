import { expect, test } from 'bun:test';
import { chapterNeighbors } from './chapterNeighbors';

test('moves within a book and across books', () => {
  expect(chapterNeighbors({ book: 'Matt', chapter: 11 })).toEqual({
    previous: { book: 'Matt', chapter: 10 },
    next: { book: 'Matt', chapter: 12 },
  });
  expect(chapterNeighbors({ book: 'Mark', chapter: 1 }).previous).toEqual({
    book: 'Matt',
    chapter: 28,
  });
  expect(chapterNeighbors({ book: 'Matt', chapter: 28 }).next).toEqual({
    book: 'Mark',
    chapter: 1,
  });
  expect(chapterNeighbors({ book: 'Gen', chapter: 1 }).previous).toBeNull();
  expect(chapterNeighbors({ book: 'Rev', chapter: 22 }).next).toBeNull();
});
