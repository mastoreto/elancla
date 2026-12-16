import { describe, expect, test } from 'bun:test';
import { getMessages } from 'src/i18n';
import { achievementLabel, editionAchievements } from './achievementLabels';

const messages = getMessages('es').participant;

describe('editionAchievements', () => {
  test('lists the streaks that fit and one per full week', () => {
    expect(editionAchievements(15)).toEqual([
      'first-reading',
      'first-quiz',
      'streak-3',
      'streak-7',
      'streak-14',
      'week-1',
      'week-2',
      'challenge-complete',
    ]);
    expect(editionAchievements(5)).toEqual([
      'first-reading',
      'first-quiz',
      'streak-3',
      'challenge-complete',
    ]);
  });
});

describe('editionAchievements with constancy', () => {
  test('adds the constancy medal last, only where days can be late', () => {
    expect(editionAchievements(5, { constancy: true }).at(-1)).toBe(
      'constancy'
    );
    expect(editionAchievements(5)).not.toContain('constancy');
  });
});

describe('achievementLabel', () => {
  test('names every kind of achievement', () => {
    expect(achievementLabel('first-reading', messages)).toBe('Primera lectura');
    expect(achievementLabel('streak-7', messages)).toBe('Racha de 7 días');
    expect(achievementLabel('week-2', messages)).toBe('Semana 2 completa');
    expect(achievementLabel('constancy', messages)).toBe(
      'Constancia: sin cortar la racha'
    );
  });
});
