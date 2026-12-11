import { describe, expect, test } from 'bun:test';
import { challengeWeeks } from './challengeWeeks';

describe('challengeWeeks', () => {
  test('counts the weeks of the edition and the current one', () => {
    expect(challengeWeeks({ totalDays: 61, latestAvailableDay: 15 })).toEqual({
      total: 9,
      current: 3,
    });
    expect(challengeWeeks({ totalDays: 14, latestAvailableDay: 7 })).toEqual({
      total: 2,
      current: 1,
    });
  });

  test('has no current week before the first day is published', () => {
    expect(
      challengeWeeks({ totalDays: 61, latestAvailableDay: 0 }).current
    ).toBe(null);
  });
});
