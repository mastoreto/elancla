import { expect, test } from 'bun:test';
import { bibleBookName } from '@ancla/content/bibleBooks';
import { parseCitation } from './parseCitation';

const nameOf = (code: string) => bibleBookName(code, 'es');

test('finds books by name or abbreviation, with a chapter', () => {
  expect(parseCitation('Jn 3:16', nameOf)).toEqual({
    book: 'John',
    chapter: 3,
  });
  expect(parseCitation('mateo 11', nameOf)).toEqual({
    book: 'Matt',
    chapter: 11,
  });
  expect(parseCitation('1 corintios 13', nameOf)).toEqual({
    book: '1Cor',
    chapter: 13,
  });
  expect(parseCitation('Salmo 23', nameOf)).toEqual({
    book: 'Ps',
    chapter: 23,
  });
  expect(parseCitation('génesis', nameOf)).toEqual({
    book: 'Gen',
    chapter: null,
  });
});

test('nothing for unknown books or chapters', () => {
  expect(parseCitation('xyz 3', nameOf)).toBeNull();
  expect(parseCitation('mateo 40', nameOf)).toBeNull();
  expect(parseCitation('j', nameOf)).toBeNull();
});
