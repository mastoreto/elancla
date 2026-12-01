import { describe, expect, test } from 'bun:test';
import { formatPreachedOn } from './formatPreachedOn';

describe('formatPreachedOn', () => {
  test('formats the date without shifting the day', () => {
    expect(formatPreachedOn('2026-11-01', 'en-US')).toBe('Nov 01, 2026');
  });

  test('uses the language of the page and drops abbreviation dots', () => {
    const label = formatPreachedOn('2026-03-15', 'es');
    expect(label).not.toContain('.');
    expect(label).toContain('2026');
  });
});
