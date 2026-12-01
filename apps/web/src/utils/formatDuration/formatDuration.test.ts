import { describe, expect, test } from 'bun:test';
import { formatDuration } from './formatDuration';

describe('formatDuration', () => {
  test('minutes and seconds under an hour', () => {
    expect(formatDuration(2530)).toBe('42:10');
    expect(formatDuration(59)).toBe('0:59');
  });

  test('hours, with padded minutes and seconds', () => {
    expect(formatDuration(3723)).toBe('1:02:03');
  });

  test('zero is 0:00', () => {
    expect(formatDuration(0)).toBe('0:00');
  });

  test('null when there is no usable duration', () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(undefined)).toBeNull();
    expect(formatDuration(-5)).toBeNull();
  });
});
