import type { AchievementId } from '@ancla/contracts/challenges/challengeAchievements';
import { CHALLENGE_DAYS_PER_WEEK } from '@ancla/contracts/challenges/challengeConstants';

interface AchievedInput {
  readDays: ReadonlySet<number>;
  quizDays: readonly number[];
  totalDays: number;
}

/** The first day `count` days in a row were read, ending on it; `null` when it never happened. */
function streakDay(
  readDays: ReadonlySet<number>,
  count: number,
  totalDays: number
): number | null {
  let run = 0;
  for (let day = 1; day <= totalDays; day++) {
    run = readDays.has(day) ? run + 1 : 0;
    if (run >= count) return day;
  }
  return null;
}

/**
 * The day of the edition an earned achievement was reached on ("Conseguido el día 7"), counted in
 * days of the edition: the app keeps no history of when each one unlocked.
 */
export function achievedOnDay(
  id: AchievementId,
  { readDays, quizDays, totalDays }: AchievedInput
): number | null {
  if (id === 'first-reading')
    return readDays.size > 0 ? Math.min(...readDays) : null;
  if (id === 'first-quiz')
    return quizDays.length > 0 ? Math.min(...quizDays) : null;
  if (id === 'challenge-complete' || id === 'constancy')
    return totalDays > 0 ? totalDays : null;
  const [kind, count] = id.split('-');
  const target = Number(count);
  return kind === 'streak'
    ? streakDay(readDays, target, totalDays)
    : target * CHALLENGE_DAYS_PER_WEEK;
}
