import { describe, expect, test } from 'bun:test';
import { formatCalendarDay, formatDay } from './formatDate';

describe('formatDate', () => {
  test('uses the church time zone for instants', () => {
    // 01:00 UTC on the 14th is still the 13th in Montevideo.
    expect(formatDay('2026-01-14T01:00:00Z', 'es', 'America/Montevideo')).toBe(
      '13 de enero'
    );
  });

  test('keeps calendar days as they are', () => {
    expect(formatCalendarDay('2026-01-13', 'en')).toBe('January 13');
  });
});
