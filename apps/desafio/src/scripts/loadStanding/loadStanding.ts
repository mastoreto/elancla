import type { ParticipantProgressDto } from '@ancla/contracts';
import {
  type AchievementSummary,
  summarizeAchievements,
} from '@ancla/contracts/challenges/challengeAchievements';
import {
  type DayStatus,
  dayStatus,
} from '@ancla/contracts/challenges/dayStatus';
import { loadProgress } from 'src/scripts/challengeApi';

export interface Standing {
  progress: ParticipantProgressDto | null;
  readDays: ReadonlySet<number>;
  summary: AchievementSummary;
  statusOf: (day: number) => DayStatus;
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
  });
  return {
    progress,
    readDays,
    summary,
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
