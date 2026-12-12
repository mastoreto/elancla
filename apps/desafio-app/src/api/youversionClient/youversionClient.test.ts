import { expect, test } from 'bun:test';
import { parseCopyright, parsePassageText } from './youversionClient';

test('parsePassageText takes the trimmed content', () => {
  expect(parsePassageText({ id: 'EPH.2', content: ' Texto ' })).toBe('Texto');
});

test('parsePassageText is null without usable content', () => {
  expect(parsePassageText(null)).toBeNull();
  expect(parsePassageText({ content: '  ' })).toBeNull();
  expect(parsePassageText({ content: 3 })).toBeNull();
});

test('parseCopyright prefers the short copyright, then the promotional text', () => {
  expect(parseCopyright({ copyright: 'A', promotional_content: 'B' })).toBe(
    'A'
  );
  expect(parseCopyright({ copyright: ' ', promotional_content: 'B' })).toBe(
    'B'
  );
  expect(parseCopyright({})).toBeNull();
});
