import { CHALLENGE_DAYS_PER_WEEK } from "./challengeConstants";

/*
 * Streaks and achievements of a participant (D-62). Pure and shared by the site and the app, so
 * both show the same thing; nothing here is stored. Days are the devotional days of the edition.
 */

export const STREAK_MILESTONES = [3, 7, 14] as const;

export type AchievementId =
  | "first-reading"
  | `streak-${(typeof STREAK_MILESTONES)[number]}`
  | `week-${number}`
  | "first-quiz"
  | "challenge-complete"
  /** Finished every day without ever needing the grace save. */
  | "constancy";

export interface AchievementInput {
  /** Days read (any order, duplicates allowed). */
  readDays: readonly number[];
  /** The last day already published; today's reading not done yet does not break the streak. */
  latestAvailableDay: number;
  /** Every day of the edition, published or not. */
  totalDays: number;
  /** Days whose quiz was answered. */
  quizDays?: readonly number[];
  /**
   * The grace save was used (a streak break happened). Constancy is only earned when it is known
   * to be `false`, so an offline visitor does not get it by default.
   */
  graceUsed?: boolean;
}

export interface AchievementSummary {
  currentStreak: number;
  longestStreak: number;
  completedWeeks: number[];
  achievements: AchievementId[];
  challengeCompleted: boolean;
}

function streakEndingAt(read: ReadonlySet<number>, lastDay: number): number {
  let streak = 0;
  for (let day = lastDay; day >= 1 && read.has(day); day--) streak++;
  return streak;
}

function longestRun(read: ReadonlySet<number>): number {
  let longest = 0;
  for (const day of read) {
    if (read.has(day - 1)) continue;
    let run = 1;
    while (read.has(day + run)) run++;
    longest = Math.max(longest, run);
  }
  return longest;
}

function weeksCompleted(
  read: ReadonlySet<number>,
  totalDays: number,
): number[] {
  const weeks: number[] = [];
  const fullWeeks = Math.floor(totalDays / CHALLENGE_DAYS_PER_WEEK);
  for (let week = 1; week <= fullWeeks; week++) {
    const firstDay = (week - 1) * CHALLENGE_DAYS_PER_WEEK + 1;
    const days = Array.from(
      { length: CHALLENGE_DAYS_PER_WEEK },
      (_, i) => firstDay + i,
    );
    if (days.every((day) => read.has(day))) weeks.push(week);
  }
  return weeks;
}

function isComplete(read: ReadonlySet<number>, totalDays: number): boolean {
  if (totalDays < 1) return false;
  for (let day = 1; day <= totalDays; day++) if (!read.has(day)) return false;
  return true;
}

export function summarizeAchievements(
  input: AchievementInput,
): AchievementSummary {
  const read = new Set(
    input.readDays.filter((day) => day >= 1 && day <= input.totalDays),
  );
  const lastDay = read.has(input.latestAvailableDay)
    ? input.latestAvailableDay
    : input.latestAvailableDay - 1;
  const currentStreak = streakEndingAt(read, lastDay);
  const longestStreak = longestRun(read);
  const completedWeeks = weeksCompleted(read, input.totalDays);
  const challengeCompleted = isComplete(read, input.totalDays);

  const achievements: AchievementId[] = [];
  if (read.size > 0) achievements.push("first-reading");
  for (const milestone of STREAK_MILESTONES) {
    if (longestStreak >= milestone) achievements.push(`streak-${milestone}`);
  }
  for (const week of completedWeeks) achievements.push(`week-${week}`);
  if ((input.quizDays?.length ?? 0) > 0) achievements.push("first-quiz");
  if (challengeCompleted) achievements.push("challenge-complete");
  if (challengeCompleted && input.graceUsed === false)
    achievements.push("constancy");

  return {
    currentStreak,
    longestStreak,
    completedWeeks,
    achievements,
    challengeCompleted,
  };
}
