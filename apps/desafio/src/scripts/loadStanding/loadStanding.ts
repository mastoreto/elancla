import type { ParticipantProgressDto } from '@ancla/contracts';
import {
  type AchievementSummary,
  summarizeAchievements,
} from '@ancla/contracts/challenges/challengeAchievements';
import {
  type DayStatus,
  dayStatus,
} from '@ancla/contracts/challenges/dayStatus';
import {
  NO_GRACE_USED,
  type StreakGrace,
} from '@ancla/contracts/challenges/streakGrace';
import { loadProgress } from 'src/scripts/challengeApi';

export interface Standing {
  progress: ParticipantProgressDto | null;
  readDays: ReadonlySet<number>;
  summary: AchievementSummary;
  statusOf: (day: number) => DayStatus;
  /** The visitor's one grace save; unspent for someone with no progress yet. */
  grace: StreakGrace;
  /** Days completed late at half points. */
  halvedDays: number;
}

/**
 * The visitor's standing in the edition. `root` carries the edition's `data-total-days` and
 * `data-latest-day`, rendered by the page, and `data-archived="true"` once it ended; an offline
 * visitor gets an empty standing.
 */
export async function loadStanding(root: HTMLElement): Promise<Standing> {
  const totalDays = Number(root.dataset.totalDays);
  const latestAvailableDay = Number(root.dataset.latestDay);
  const archived = root.dataset.archived === 'true';
  const progress = await loadProgress().catch(() => null);
  const entries = progress?.entries ?? [];
  const readDays = new Set(entries.map((entry) => entry.day));
  const summary = summarizeAchievements({
    readDays: [...readDays],
    latestAvailableDay,
    totalDays,
    quizDays: entries
      .filter((entry) => entry.quizAnswered)
      .map((entry) => entry.day),
    // Unknown offline: constancy is only earned when the grace is known to be unspent.
    graceUsed: progress ? progress.grace.used : undefined,
  });
  return {
    progress,
    readDays,
    summary,
    grace: progress?.grace ?? NO_GRACE_USED,
    halvedDays: entries.filter((entry) => entry.recovery === 'halved').length,
    statusOf: (day) => {
      const status = dayStatus(day, { readDays, latestAvailableDay });
      // An edition that ended has no "today": its last day unread is just unread.
      return archived && status === 'today' ? 'missed' : status;
    },
  };
}

/**
 * Colors every day (`[data-day][data-day-status]`) by what the visitor did and shows the "read"
 * mark of every read `[data-challenge-day]`. Legend swatches have no day: they keep their status.
 */
export function paintDayStatuses(scope: ParentNode, standing: Standing): void {
  for (const element of scope.querySelectorAll<HTMLElement>(
    '[data-day][data-day-status]'
  )) {
    element.dataset.dayStatus = standing.statusOf(Number(element.dataset.day));
  }
  for (const item of scope.querySelectorAll<HTMLElement>(
    '[data-challenge-day]'
  )) {
    const mark = item.querySelector<HTMLElement>('[data-read-mark]');
    if (mark)
      mark.hidden = !standing.readDays.has(Number(item.dataset.challengeDay));
  }
}
