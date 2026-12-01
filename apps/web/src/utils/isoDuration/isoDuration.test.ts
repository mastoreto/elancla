import { describe, expect, test } from 'bun:test';
import { isoDuration } from './isoDuration';

describe('isoDuration', () => {
  test('hours, minutes and seconds', () => {
    expect(isoDuration(3723)).toBe('PT1H2M3S');
  });

  test('omits the zero parts', () => {
    expect(isoDuration(3600)).toBe('PT1H');
    expect(isoDuration(90)).toBe('PT1M30S');
    expect(isoDuration(45)).toBe('PT45S');
  });

  test('zero is PT0S', () => {
    expect(isoDuration(0)).toBe('PT0S');
  });

  test('null when there is no usable duration', () => {
    expect(isoDuration(null)).toBeNull();
    expect(isoDuration(undefined)).toBeNull();
    expect(isoDuration(-1)).toBeNull();
    expect(isoDuration(Number.NaN)).toBeNull();
  });

  test('drops fractions of a second', () => {
    expect(isoDuration(61.9)).toBe('PT1M1S');
  });
});
