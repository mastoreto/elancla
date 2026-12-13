import { describe, expect, test } from 'bun:test';
import { findBook, parseBibleCitation } from './parseBibleCitation';

const BOOKS = [
  { code: 'Ps', name: 'Salmos', chapters: 150 },
  { code: 'Jonah', name: 'Jonás', chapters: 4 },
  { code: 'John', name: 'Juan', chapters: 21 },
  { code: '1John', name: '1 Juan', chapters: 5 },
];

describe('parseBibleCitation', () => {
  test('reads short forms, chapters and verses', () => {
    expect(parseBibleCitation('Jn 3:16', BOOKS, 'es')).toEqual({
      book: 'John',
      chapter: 3,
      verse: 16,
    });
    expect(parseBibleCitation('1 Juan 4', BOOKS, 'es')).toEqual({
      book: '1John',
      chapter: 4,
      verse: null,
    });
  });

  test('accepts the start of a name and ignores accents', () => {
    expect(parseBibleCitation('salmo 23', BOOKS, 'es')?.book).toBe('Ps');
    expect(parseBibleCitation('jonas 2', BOOKS, 'es')?.book).toBe('Jonah');
  });

  test('rejects what is not a real chapter', () => {
    expect(parseBibleCitation('Juan 30', BOOKS, 'es')).toBeNull();
    expect(parseBibleCitation('Juan', BOOKS, 'es')).toBeNull();
    expect(parseBibleCitation('Xyz 1', BOOKS, 'es')).toBeNull();
  });
});

describe('findBook', () => {
  test('prefers a short form over a name that starts the same', () => {
    expect(findBook('jn', BOOKS, 'es')?.code).toBe('John');
  });
});
