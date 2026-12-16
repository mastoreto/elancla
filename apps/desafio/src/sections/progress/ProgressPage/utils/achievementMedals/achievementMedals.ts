import type { AchievementId } from '@ancla/contracts/challenges/challengeAchievements';
import { CHALLENGE_DAYS_PER_WEEK } from '@ancla/contracts/challenges/challengeConstants';
import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';

export type MedalTone = 'sky' | 'sun' | 'ember';

export interface AchievementMedal {
  icon: ChallengeIconName;
  tone: MedalTone;
}

/** The medal of each kind of achievement, as the app design draws it. */
export function achievementMedal(id: AchievementId): AchievementMedal {
  if (id === 'first-reading') return { icon: 'book', tone: 'sky' };
  if (id === 'first-quiz') return { icon: 'quiz', tone: 'sun' };
  if (id === 'challenge-complete') return { icon: 'star', tone: 'sun' };
  if (id === 'constancy') return { icon: 'shield', tone: 'ember' };
  return id.startsWith('streak-')
    ? { icon: 'flame', tone: 'ember' }
    : { icon: 'calendarCheck', tone: 'sky' };
}

interface AchievementDayInput {
  readDays: ReadonlySet<number>;
  quizDays: ReadonlySet<number>;
  totalDays: number;
}

const earliest = (days: ReadonlySet<number>): number | null =>
  days.size > 0 ? Math.min(...days) : null;

/** The first day whose streak reaches `length` days, or `null`. */
function streakDay(
  readDays: ReadonlySet<number>,
  length: number
): number | null {
  const sorted = [...readDays].sort((a, b) => a - b);
  let run = 0;
  let previous = Number.NaN;
  for (const day of sorted) {
    run = day === previous + 1 ? run + 1 : 1;
    previous = day;
    if (run >= length) return day;
  }
  return null;
}

/**
 * The challenge day an earned achievement belongs to ("Conseguido el día 7"): the day that
 * completed it. Only meaningful for achievements already earned.
 */
export function achievementDay(
  id: AchievementId,
  { readDays, quizDays, totalDays }: AchievementDayInput
): number | null {
  if (id === 'first-reading') return earliest(readDays);
  if (id === 'first-quiz') return earliest(quizDays);
  if (id === 'challenge-complete' || id === 'constancy') return totalDays;
  const [kind, count] = id.split('-');
  return kind === 'streak'
    ? streakDay(readDays, Number(count))
    : Number(count) * CHALLENGE_DAYS_PER_WEEK;
}
