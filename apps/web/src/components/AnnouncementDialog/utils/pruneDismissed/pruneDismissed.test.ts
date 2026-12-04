import { describe, expect, test } from 'bun:test';
import { pruneDismissed } from './pruneDismissed';

describe('pruneDismissed', () => {
  test('drops the ids that no longer come in the page', () => {
    expect(pruneDismissed(['a', 'old'], ['a', 'b'])).toEqual(['a']);
  });

  test('removes duplicates and keeps the order', () => {
    expect(pruneDismissed(['b', 'a', 'b'], ['a', 'b'])).toEqual(['b', 'a']);
  });

  test('is empty when nothing is current', () => {
    expect(pruneDismissed(['a'], [])).toEqual([]);
  });
});
