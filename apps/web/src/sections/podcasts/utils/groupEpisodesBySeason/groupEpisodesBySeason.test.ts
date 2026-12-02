import { describe, expect, test } from 'bun:test';
import { groupEpisodesBySeason } from './groupEpisodesBySeason';

const episode = (season: number | null, id: string) => ({ season, id });

describe('groupEpisodesBySeason', () => {
  test('keeps the incoming order inside and between seasons', () => {
    const groups = groupEpisodesBySeason([
      episode(2, 'a'),
      episode(2, 'b'),
      episode(1, 'c'),
    ]);
    expect(groups.map((group) => group.season)).toEqual([2, 1]);
    expect(groups[0].episodes.map((item) => item.id)).toEqual(['a', 'b']);
  });

  test('puts the episodes without a season last', () => {
    const groups = groupEpisodesBySeason([
      episode(null, 'a'),
      episode(1, 'b'),
      episode(null, 'c'),
    ]);
    expect(groups.map((group) => group.season)).toEqual([1, null]);
    expect(groups[1].episodes.map((item) => item.id)).toEqual(['a', 'c']);
  });

  test('is empty without episodes', () => {
    expect(groupEpisodesBySeason([])).toEqual([]);
  });
});
