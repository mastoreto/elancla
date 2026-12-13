import { expect, test } from 'bun:test';
import { achievementLabel, editionAchievements } from './editionAchievements';

const messages = {
  achievementFirstReading: 'first',
  achievementFirstQuiz: 'quiz',
  achievementComplete: 'done',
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
