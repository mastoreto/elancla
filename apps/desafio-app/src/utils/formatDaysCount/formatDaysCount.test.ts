import { describe, expect, test } from 'bun:test';
import { formatDaysCount } from './formatDaysCount';

const messages = { daysCount: '{count} días', daysCountOne: '{count} día' };

describe('formatDaysCount', () => {
  test('agrees with the count', () => {
    expect(formatDaysCount('es', messages, 1)).toBe('1 día');
    expect(formatDaysCount('es', messages, 0)).toBe('0 días');
    expect(formatDaysCount('es', messages, 5)).toBe('5 días');
  });
});
