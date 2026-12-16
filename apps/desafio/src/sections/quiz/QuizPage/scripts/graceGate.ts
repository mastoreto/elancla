import { graceNoticeKind } from '@ancla/contracts/challenges/streakGrace';
import { loadProgress } from 'src/scripts/challengeApi';
import { showGraceNotice } from 'src/scripts/graceNotice';

/**
 * Before a late day's quiz starts, says what the day is worth: that the grace save is about to be
 * used, that it already covers the day, or that the day now counts half. Today's quiz, a day
 * already done and editions that release everything at once say nothing.
 */
export async function initGraceGate(root: HTMLElement): Promise<void> {
  const day = Number(root.dataset.day);
  const latestDay = Number(root.dataset.latestDay);
  const late = root.dataset.dailyRelease === 'true' && day < latestDay;
  if (!late) return;
  const progress = await loadProgress().catch(() => null);
  if (progress?.entries.some((entry) => entry.day === day)) return;
  showGraceNotice(
    root,
    graceNoticeKind(
      progress?.grace ?? { used: false, coveredThroughDay: null },
      day
    )
  );
}
