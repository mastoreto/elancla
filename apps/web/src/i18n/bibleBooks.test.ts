import { describe, expect, test } from 'bun:test';
import { locales } from './config';
import { messages } from './messages';

const BIBLE_BOOK_COUNT = 66;

describe('bible book names', () => {
  const codes = Object.keys(messages.es.bibleBooks);

  test('cover the 66 books of the canon', () => {
    expect(codes).toHaveLength(BIBLE_BOOK_COUNT);
  });

  for (const locale of locales) {
    test(`${locale} names every book once`, () => {
      const names: Record<string, string> = messages[locale].bibleBooks;
      expect(Object.keys(names).sort()).toEqual([...codes].sort());
      for (const code of codes) expect(names[code]?.trim()).toBeTruthy();
    });
  }
});
