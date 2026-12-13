import { expect, test } from 'bun:test';
import { achievedOnDay } from './achievedOnDay';

const input = {
  readDays: new Set([2, 3, 4, 6, 7, 8, 9]),
  quizDays: [4, 7],
  totalDays: 40,
};

test('the edition day each achievement was reached on', () => {
  expect(achievedOnDay('first-reading', input)).toBe(2);
  expect(achievedOnDay('first-quiz', input)).toBe(4);
  expect(achievedOnDay('streak-3', input)).toBe(4);
  expect(achievedOnDay('week-2', input)).toBe(14);
  expect(achievedOnDay('streak-7', input)).toBeNull();
});
