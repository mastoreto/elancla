import type { ParticipantProgressDto } from '@ancla/contracts';
import {
  type AchievementSummary,
  summarizeAchievements,
} from '@ancla/contracts/challenges/challengeAchievements';
import { type ChallengeDays, challengeDays } from '../challengeDays';

interface DaySummary {
  day: number;
  state: 'published' | 'next';
}

export interface EditionProgress {
  days: ChallengeDays;
  /** The day to read today (`days.latestAvailableDay`), so the standing feeds `dayStatus`. */
  latestAvailableDay: number;
  entries: ParticipantProgressDto['entries'];
  readDays: ReadonlySet<number>;
  quizDays: number[];
  summary: AchievementSummary;
  points: number;
}

/** The participant's standing in the edition: what every progress view starts from. */
export function editionProgress(
  devotionals: readonly DaySummary[],
  progress: ParticipantProgressDto | null
): EditionProgress {
  const days = challengeDays(devotionals);
  const entries = progress?.entries ?? [];
  const quizDays = entries
    .filter((entry) => entry.quizAnswers !== null)
    .map((entry) => entry.day);
  const readDays = new Set(entries.map((entry) => entry.day));
  const summary = summarizeAchievements({
    readDays: [...readDays],
    latestAvailableDay: days.latestAvailableDay,
    totalDays: days.totalDays,
    quizDays,
  });
  return {
    days,
    latestAvailableDay: days.latestAvailableDay,
    entries,
    readDays,
    quizDays,
    summary,
    points: progress?.points.total ?? 0,
  };
}
