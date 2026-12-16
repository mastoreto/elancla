import { expect, test } from 'bun:test';
import { achievementLabel, editionAchievements } from './editionAchievements';

const messages = {
  achievementFirstReading: 'first',
  achievementFirstQuiz: 'quiz',
  achievementComplete: 'done',
  achievementConstancy: 'steady',
  achievementStreak: 'streak {count}',
  achievementWeek: 'week {week}',
};

test('lists streaks that fit and one achievement per full week', () => {
  expect(editionAchievements(8)).toEqual([
    'first-reading',
    'first-quiz',
    'streak-3',
    'streak-7',
    'week-1',
    'challenge-complete',
  ]);
});

test('labels streaks and weeks with their number', () => {
  expect(achievementLabel('streak-14', messages)).toBe('streak 14');
  expect(achievementLabel('week-2', messages)).toBe('week 2');
  expect(achievementLabel('challenge-complete', messages)).toBe('done');
});

test('constancy is listed last, and only where days can be late', () => {
  expect(editionAchievements(8, { constancy: true }).at(-1)).toBe('constancy');
  expect(editionAchievements(8)).not.toContain('constancy');
  expect(achievementLabel('constancy', messages)).toBe('steady');
});
