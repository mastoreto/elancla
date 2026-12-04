import { describe, expect, test } from 'bun:test';
import { pickAnnouncementToShow } from './pickAnnouncementToShow';

describe('pickAnnouncementToShow', () => {
  test('picks the first one when none was closed', () => {
    expect(pickAnnouncementToShow(['a', 'b'], [])).toBe('a');
  });

  test('skips the closed ones and keeps the priority order', () => {
    expect(pickAnnouncementToShow(['a', 'b', 'c'], ['a'])).toBe('b');
    expect(pickAnnouncementToShow(['a', 'b', 'c'], new Set(['a', 'c']))).toBe(
      'b'
    );
  });

  test('is null when all were closed or there are none', () => {
    expect(pickAnnouncementToShow(['a', 'b'], ['b', 'a'])).toBeNull();
    expect(pickAnnouncementToShow([], ['a'])).toBeNull();
  });
});
