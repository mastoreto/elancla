import { expect, test } from 'bun:test';
import { challengeDays } from './challengeDays';

test('counts the last day and the last published one', () => {
  expect(
    challengeDays([
      { day: 1, state: 'published' },
      { day: 2, state: 'published' },
      { day: 3, state: 'next' },
    ])
  ).toEqual({ totalDays: 3, latestAvailableDay: 2 });
});

test('an edition without days has none', () => {
  expect(challengeDays([])).toEqual({ totalDays: 0, latestAvailableDay: 0 });
});
