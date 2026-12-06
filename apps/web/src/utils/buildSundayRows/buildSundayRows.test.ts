import { describe, expect, test } from 'bun:test';
import type { HomeActivity } from '@ancla/content';
import { buildSundayRows } from './buildSundayRows';

const copy = {
  descriptions: { worship: 'We sing', bibleSchool: 'Study' },
  end: { title: 'Ends', text: 'Stay' },
};
const bibleSchool: HomeActivity = {
  kind: 'bibleSchool',
  weekday: 0,
  start: '10:00',
  end: null,
  title: 'Bible school',
};
const worship: HomeActivity = {
  kind: 'worship',
  weekday: 0,
  start: '11:15',
  end: '13:00',
  title: 'Service',
};
const prayer: HomeActivity = {
  kind: null,
  weekday: 3,
  start: '19:00',
  end: null,
  title: 'Prayer',
};

describe('buildSundayRows', () => {
  test('one row per activity and the end row after a worship with an end', () => {
    expect(buildSundayRows([bibleSchool, worship], copy, 'en')).toEqual([
      { time: '10:00', title: 'Bible school', text: 'Study' },
      { time: '11:15', title: 'Service', text: 'We sing' },
      { time: '13:00', title: 'Ends', text: 'Stay' },
    ]);
  });

  test('a summer set without Bible school simply has no such row', () => {
    expect(
      buildSundayRows([worship], copy, 'en').map((row) => row.time)
    ).toEqual(['11:15', '13:00']);
  });

  test('a worship without an end has no end row', () => {
    const rows = buildSundayRows([{ ...worship, end: null }], copy, 'en');
    expect(rows).toHaveLength(1);
  });

  test('an activity without a kind has no description and names its day', () => {
    expect(buildSundayRows([prayer], copy, 'en')).toEqual([
      { time: '19:00', title: 'Wednesday · Prayer', text: '' },
    ]);
  });

  test('no activities, no rows', () => {
    expect(buildSundayRows([], copy, 'es')).toEqual([]);
  });
});
