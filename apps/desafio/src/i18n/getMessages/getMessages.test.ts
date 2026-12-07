import { describe, expect, test } from 'bun:test';
import { locales } from '../config';
import { getMessages, interpolate } from './getMessages';

describe('messages', () => {
  test('every language has every key', () => {
    const keys = Object.keys(getMessages('es')).sort();
    for (const locale of locales) {
      expect(Object.keys(getMessages(locale)).sort()).toEqual(keys);
    }
  });

  test('interpolates placeholders', () => {
    expect(interpolate('Día {day}', { day: 3 })).toBe('Día 3');
  });
});
