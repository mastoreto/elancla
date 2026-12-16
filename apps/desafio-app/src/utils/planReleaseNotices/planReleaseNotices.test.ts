import { describe, expect, test } from 'bun:test';
import { planReleaseNotices } from './planReleaseNotices';

const now = new Date('2027-01-03T12:00:00Z');

describe('planReleaseNotices', () => {
  test('keeps only releases still ahead, earliest first', () => {
    const plan = planReleaseNotices({
      now,
      publishAts: [
        '2027-01-05T10:00:00Z',
        '2027-01-02T10:00:00Z',
        '2027-01-04T10:00:00Z',
        'not a date',
      ],
    });
    expect(plan.map((date) => date.toISOString())).toEqual([
      '2027-01-04T10:00:00.000Z',
      '2027-01-05T10:00:00.000Z',
    ]);
  });

  test('caps how many are scheduled', () => {
    const publishAts = Array.from(
      { length: 30 },
      (_, index) => `2027-02-${String(index + 1).padStart(2, '0')}T10:00:00Z`
    );
    expect(planReleaseNotices({ now, publishAts })).toHaveLength(14);
  });
});
