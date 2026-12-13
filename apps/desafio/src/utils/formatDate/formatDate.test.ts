import { describe, expect, test } from 'bun:test';
import {
  formatCalendarDay,
  formatDay,
  formatLongDay,
  formatShortDay,
  formatTime,
  formatWeekdayDay,
  formatWeekdayInitial,
} from './formatDate';

const SATURDAY = '2026-12-12T09:00:00Z';
const MONTEVIDEO = 'America/Montevideo';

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

  test('writes the weekday forms of the app design', () => {
    expect(formatLongDay(SATURDAY, 'es', MONTEVIDEO)).toBe(
      'Sábado 12 de diciembre'
    );
    expect(formatWeekdayDay(SATURDAY, 'es', MONTEVIDEO)).toBe('Sábado 12');
    expect(formatWeekdayInitial(SATURDAY, 'es', MONTEVIDEO)).toBe('S');
  });

  test('writes short days and release hours', () => {
    expect(formatShortDay(SATURDAY, 'es', MONTEVIDEO)).toBe('12 dic');
    expect(formatTime(SATURDAY, 'es', MONTEVIDEO)).toBe('6:00');
  });
});
