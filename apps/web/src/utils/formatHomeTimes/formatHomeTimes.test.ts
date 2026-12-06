import { describe, expect, test } from 'bun:test';
import type { HomeActivity } from '@ancla/content';
import { formatHomeTimes } from './formatHomeTimes';

const activity = (overrides: Partial<HomeActivity>): HomeActivity => ({
  kind: null,
  weekday: 0,
  start: '09:30',
  end: null,
  title: 'Escuela bíblica',
  ...overrides,
});

describe('formatHomeTimes', () => {
  test('joins the activities with the language conjunction', () => {
    const text = formatHomeTimes(
      [activity({}), activity({ start: '11:00', title: 'Culto' })],
      'es'
    );
    expect(text).toBe('Escuela bíblica 09:30 y culto 11:00');
  });

  test('a single activity, with no conjunction', () => {
    expect(formatHomeTimes([activity({ title: 'Culto' })], 'es')).toBe(
      'Culto 09:30'
    );
  });

  test('an activity of another day names it', () => {
    expect(
      formatHomeTimes([activity({ weekday: 3, title: 'Oración' })], 'es')
    ).toBe('Oración (Mié) 09:30');
  });

  test('nothing marked, empty text', () => {
    expect(formatHomeTimes([], 'es')).toBe('');
  });
});
