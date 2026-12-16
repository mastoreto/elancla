import type { AchievementId } from "../challengeAchievements";
import { CHALLENGE_DAYS_PER_WEEK } from "../challengeConstants";

interface AchievementProgressInput {
  readDays: ReadonlySet<number>;
  longestStreak: number;
  quizCount: number;
  totalDays: number;
  /** The grace save was used: constancy is lost. */
  graceUsed?: boolean;
}

export interface AchievementProgress {
  current: number;
  target: number;
}

function readInWeek(readDays: ReadonlySet<number>, week: number): number {
  const firstDay = (week - 1) * CHALLENGE_DAYS_PER_WEEK + 1;
  let count = 0;
  for (let day = firstDay; day < firstDay + CHALLENGE_DAYS_PER_WEEK; day++)
    if (readDays.has(day)) count++;
  return count;
}

/** How far the participant is from an achievement, for its progress bar. */
export function achievementProgress(
  id: AchievementId,
  input: AchievementProgressInput,
): AchievementProgress {
  if (id === "first-reading")
    return { current: Math.min(input.readDays.size, 1), target: 1 };
  if (id === "first-quiz")
    return { current: Math.min(input.quizCount, 1), target: 1 };
  if (id === "challenge-complete")
    return { current: input.readDays.size, target: input.totalDays };
  if (id === "constancy")
    return {
      current: input.graceUsed ? 0 : input.readDays.size,
      target: input.totalDays,
    };
  const [kind, count] = id.split("-");
  const target = Number(count);
  if (kind === "streak")
    return { current: Math.min(input.longestStreak, target), target };
  return {
    current: readInWeek(input.readDays, target),
    target: CHALLENGE_DAYS_PER_WEEK,
  };
}
