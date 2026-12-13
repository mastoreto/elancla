import { expect, test } from 'bun:test';
import { countdownParts, firstReleaseAt } from './countdown';

test('the first scheduled day sets the countdown', () => {
  expect(
    firstReleaseAt([
      { state: 'next', publishAt: '2027-01-19T09:00:00Z' },
      { state: 'next', publishAt: '2027-01-18T09:00:00Z' },
    ])
  ).toBe('2027-01-18T09:00:00Z');
  expect(firstReleaseAt([])).toBeNull();
});

test('days, hours and minutes left, never negative', () => {
  const now = Date.parse('2027-01-16T07:30:00Z');
  expect(countdownParts(Date.parse('2027-01-18T09:00:00Z'), now)).toEqual({
    days: 2,
    hours: 1,
    minutes: 30,
  });
  expect(countdownParts(now - 1000, now)).toEqual({
    days: 0,
    hours: 0,
    minutes: 0,
  });
});
