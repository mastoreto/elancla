import {
  type AchievementId,
  STREAK_MILESTONES,
} from '@ancla/contracts/challenges/challengeAchievements';
import { CHALLENGE_DAYS_PER_WEEK } from '@ancla/contracts/challenges/challengeConstants';
import { interpolate } from '../interpolate';

interface AchievementMessages {
  achievementFirstReading: string;
  achievementFirstQuiz: string;
  achievementComplete: string;
  achievementConstancy: string;
  achievementStreak: string;
  achievementWeek: string;
}

/** Every achievement an edition of `totalDays` can give, in the order the screen lists them. */
export function editionAchievements(
  totalDays: number,
  /** Constancy only exists where days can be late (days come out one by one). */
  options: { constancy?: boolean } = {}
): AchievementId[] {
  const weeks = Math.floor(totalDays / CHALLENGE_DAYS_PER_WEEK);
  return [
    'first-reading',
    'first-quiz',
    ...STREAK_MILESTONES.filter((count) => count <= totalDays).map(
      (count) => `streak-${count}` as const
    ),
    ...Array.from(
      { length: weeks },
      (_, index) => `week-${index + 1}` as const
    ),
    'challenge-complete',
    ...(options.constancy ? (['constancy'] as const) : []),
  ];
}

/** The name of an achievement in the app's language. */
export function achievementLabel(
  id: AchievementId,
  messages: AchievementMessages
): string {
  if (id === 'first-reading') return messages.achievementFirstReading;
  if (id === 'first-quiz') return messages.achievementFirstQuiz;
  if (id === 'challenge-complete') return messages.achievementComplete;
  if (id === 'constancy') return messages.achievementConstancy;
  const [kind, count] = id.split('-');
  return kind === 'streak'
    ? interpolate(messages.achievementStreak, { count: count ?? '' })
    : interpolate(messages.achievementWeek, { week: count ?? '' });
}
