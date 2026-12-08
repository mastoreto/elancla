import { describe, expect, test } from 'bun:test';
import { wrapText } from './wrapText';

// One unit per character keeps the arithmetic obvious.
const measure = (line: string): number => line.length;

describe('wrapText', () => {
  test('breaks between words when the line would overflow', () => {
    expect(wrapText('Te invitamos a celebrar', 12, measure)).toEqual([
      'Te invitamos',
      'a celebrar',
    ]);
  });

  test('keeps a word longer than the width on its own line', () => {
    expect(wrapText('a extraordinariamente b', 5, measure)).toEqual([
      'a',
      'extraordinariamente',
      'b',
    ]);
  });

  test('ignores extra spaces and returns nothing for empty text', () => {
    expect(wrapText('  uno   dos ', 20, measure)).toEqual(['uno dos']);
    expect(wrapText('   ', 20, measure)).toEqual([]);
  });
});
