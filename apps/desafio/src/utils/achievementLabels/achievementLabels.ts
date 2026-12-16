import type { AchievementId } from '@ancla/contracts/challenges/challengeAchievements';
import { STREAK_MILESTONES } from '@ancla/contracts/challenges/challengeAchievements';
import { CHALLENGE_DAYS_PER_WEEK } from '@ancla/contracts/challenges/challengeConstants';
import { interpolate, type Messages } from 'src/i18n';

type ParticipantMessages = Messages['participant'];

/** Every achievement an edition of `totalDays` can give, in the order the page lists them. */
export function editionAchievements(
  totalDays: number,
  /** Constancy only exists where days can be late: it is the edition that releases day by day. */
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

/** The name of an achievement in the page's language. */
export function achievementLabel(
  id: AchievementId,
  messages: ParticipantMessages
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
