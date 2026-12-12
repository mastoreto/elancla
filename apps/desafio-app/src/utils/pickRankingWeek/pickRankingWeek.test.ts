import { describe, expect, test } from 'bun:test';
import { pickRankingWeek } from './pickRankingWeek';

describe('pickRankingWeek', () => {
  test('opens on the current week while the edition runs and it has own points', () => {
    expect(
      pickRankingWeek({
        currentWeek: 2,
        editionEnded: false,
        pointsByWeek: { '1': 10, '2': 5 },
      })
    ).toBe(2);
  });

  test('falls back to the latest week with points when the current one has none', () => {
    expect(
      pickRankingWeek({
        currentWeek: 2,
        editionEnded: false,
        pointsByWeek: { '1': 10 },
      })
    ).toBe(1);
  });

  test('after the edition ends, opens on the latest week with points', () => {
    expect(
      pickRankingWeek({
        currentWeek: 4,
        editionEnded: true,
        pointsByWeek: { '1': 10, '3': 20, '4': 5 },
      })
    ).toBe(4);
    expect(
      pickRankingWeek({
        currentWeek: 4,
        editionEnded: true,
        pointsByWeek: { '1': 10, '3': 20 },
      })
    ).toBe(3);
  });

  test('opens on the total when there are no points at all', () => {
    expect(
      pickRankingWeek({ currentWeek: 2, editionEnded: false, pointsByWeek: {} })
    ).toBeNull();
    expect(
      pickRankingWeek({
        currentWeek: null,
        editionEnded: false,
        pointsByWeek: { '1': 0 },
      })
    ).toBeNull();
  });
});
