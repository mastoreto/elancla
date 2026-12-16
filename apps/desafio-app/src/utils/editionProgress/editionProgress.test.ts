import { expect, test } from 'bun:test';
import { editionProgress } from './editionProgress';

const devotionals = [
  { day: 1, state: 'published' as const },
  { day: 2, state: 'published' as const },
  { day: 3, state: 'next' as const },
];

test('summarizes the participant against the published days', () => {
  const result = editionProgress(devotionals, {
    year: 2027,
    entries: [
      {
        day: 1,
        readAt: '2027-01-01T10:00:00Z',
        quizAnswers: null,
        quizAnswered: false,
        recovery: 'on_time' as const,
      },
      {
        day: 2,
        readAt: '2027-01-02T10:00:00Z',
        quizAnswers: [1],
        quizAnswered: true,
        recovery: 'on_time' as const,
      },
    ],
    points: { total: 25, byWeek: { '1': 25 } },
    grace: { used: false, coveredThroughDay: null },
  });
  expect(result.days).toEqual({ totalDays: 3, latestAvailableDay: 2 });
  expect(result.quizDays).toEqual([2]);
  expect(result.summary.currentStreak).toBe(2);
  expect(result.points).toBe(25);
});

test('an empty standing without a participant', () => {
  const result = editionProgress(devotionals, null);
  expect(result.readDays.size).toBe(0);
  expect(result.points).toBe(0);
});

test('reports the grace save, the halved days and whether days can be late', () => {
  const dated = [
    { day: 1, state: 'published' as const, publishAt: '2027-01-01T09:00:00Z' },
    { day: 2, state: 'published' as const, publishAt: '2027-01-02T09:00:00Z' },
  ];
  const result = editionProgress(dated, {
    year: 2027,
    entries: [
      {
        day: 1,
        readAt: '2027-01-02T10:00:00Z',
        quizAnswers: null,
        quizAnswered: false,
        recovery: 'grace',
      },
      {
        day: 2,
        readAt: '2027-01-05T10:00:00Z',
        quizAnswers: null,
        quizAnswered: false,
        recovery: 'halved',
      },
    ],
    points: { total: 15, byWeek: { '1': 15 } },
    grace: { used: true, coveredThroughDay: 1 },
  });
  expect(result.dailyRelease).toBe(true);
  expect(result.grace).toEqual({ used: true, coveredThroughDay: 1 });
  expect(result.halvedDays).toBe(1);
  expect(editionProgress(dated, null).grace.used).toBe(false);
  expect(editionProgress(devotionals, null).dailyRelease).toBe(false);
});
