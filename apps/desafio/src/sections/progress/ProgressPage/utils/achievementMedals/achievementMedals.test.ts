import { describe, expect, test } from 'bun:test';
import { achievementDay, achievementMedal } from './achievementMedals';

const input = {
  readDays: new Set([1, 2, 4, 5, 6, 7]),
  quizDays: new Set([2]),
  totalDays: 40,
};

describe('achievementMedal', () => {
  test('draws each kind with its icon and color', () => {
    expect(achievementMedal('first-reading')).toEqual({
      icon: 'book',
      tone: 'sky',
    });
    expect(achievementMedal('streak-7')).toEqual({
      icon: 'flame',
      tone: 'ember',
    });
    expect(achievementMedal('constancy')).toEqual({
      icon: 'shield',
      tone: 'ember',
    });
    expect(achievementMedal('week-2')).toEqual({
      icon: 'calendarCheck',
      tone: 'sky',
    });
  });
});

describe('achievementDay', () => {
  test('the first reading and the first quiz', () => {
    expect(achievementDay('first-reading', input)).toBe(1);
    expect(achievementDay('first-quiz', input)).toBe(2);
  });

  test('the day a streak reaches its length', () => {
    expect(achievementDay('streak-3', input)).toBe(6);
    expect(achievementDay('streak-7', input)).toBeNull();
  });

  test('the last day of a week and of the challenge', () => {
    expect(achievementDay('week-1', input)).toBe(7);
    expect(achievementDay('challenge-complete', input)).toBe(40);
    expect(achievementDay('constancy', input)).toBe(40);
  });
});
