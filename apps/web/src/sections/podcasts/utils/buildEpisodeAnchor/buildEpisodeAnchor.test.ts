import { describe, expect, test } from 'bun:test';
import { buildEpisodeAnchor } from './buildEpisodeAnchor';

describe('buildEpisodeAnchor', () => {
  test('joins season and number', () => {
    expect(buildEpisodeAnchor(2, 5)).toBe('t2e5');
  });

  test('drops the season when there is none', () => {
    expect(buildEpisodeAnchor(null, 3)).toBe('e3');
  });

  test('has no anchor without a number', () => {
    expect(buildEpisodeAnchor(1, null)).toBeNull();
    expect(buildEpisodeAnchor(null, null)).toBeNull();
  });
});
