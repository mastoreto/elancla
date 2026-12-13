import { expect, test } from 'bun:test';
import { parseBibleRequest } from './parseBibleRequest';

test('accepts an existing chapter of an offered version', () => {
  expect(
    parseBibleRequest({ version: 'NBLA', book: 'Matt', chapter: '11' })
  ).toEqual({
    version: 'NBLA',
    book: 'Matt',
    chapter: 11,
  });
});

test('rejects unknown versions, books and chapters', () => {
  expect(
    parseBibleRequest({ version: 'RVR1960', book: 'Matt', chapter: '11' })
  ).toBeNull();
  expect(
    parseBibleRequest({ version: 'NBLA', book: 'Tob', chapter: '1' })
  ).toBeNull();
  expect(
    parseBibleRequest({ version: 'NBLA', book: 'Matt', chapter: '29' })
  ).toBeNull();
  expect(
    parseBibleRequest({ version: 'NBLA', book: 'Matt', chapter: '1.5' })
  ).toBeNull();
});
