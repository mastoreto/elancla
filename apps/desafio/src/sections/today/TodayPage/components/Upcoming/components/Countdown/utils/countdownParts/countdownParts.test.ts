import { describe, expect, test } from 'bun:test';
import { countdownParts } from './countdownParts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.parse('2026-12-13T12:00:00.000Z');

describe('countdownParts', () => {
  test('splits the time left into days, hours and minutes', () => {
    expect(
      countdownParts(NOW + 36 * DAY + 12 * HOUR + 40 * MINUTE, NOW)
    ).toEqual({ days: 36, hours: 12, minutes: 40 });
  });

  test('rounds a partial minute up', () => {
    expect(countdownParts(NOW + 30_000, NOW)).toEqual({
      days: 0,
      hours: 0,
      minutes: 1,
    });
  });

  test('stops at zero once the target passed', () => {
    expect(countdownParts(NOW - HOUR, NOW)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
    });
  });
});
