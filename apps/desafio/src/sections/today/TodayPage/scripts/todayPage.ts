import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { lateDayValue } from '@ancla/contracts/challenges/streakGrace';
import { loadRanking } from 'src/scripts/challengeApi';
import { showGraceNotice } from 'src/scripts/graceNotice';
import { loadStanding, paintDayStatuses } from 'src/scripts/loadStanding';
import { PARTICIPANT_CHANGED_EVENT } from 'src/scripts/participantEvents';
import { fillTemplate } from 'src/utils/fillTemplate';
import { pluralize } from 'src/utils/pluralize';

const PENDING_LIMIT = 3;
const NO_VALUE = '—';

interface TodayMessages {
  streakDays: string;
  streakDaysOne: string;
  positionValue: string;
  pendingMeta: string;
  pendingMetaHalf: string;
}

/** Fills "Today" with the visitor's streak, points, place, week and missed days. */
export function initTodayPage(root: HTMLElement): void {
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as TodayMessages;
  const setStat = (name: string, text: string): void => {
    const element = root.querySelector<HTMLElement>(`[data-stat="${name}"]`);
    if (element) element.textContent = text;
  };

  async function refresh(): Promise<void> {
    const standing = await loadStanding(root);
    const streak = standing.summary.currentStreak;
    setStat('streak', String(streak));
    setStat(
      'streak-label',
      pluralize(locale, streak, {
        one: messages.streakDaysOne,
        other: messages.streakDays,
      })
    );
    const points = standing.progress?.points.total ?? 0;
    setStat('points', formatPoints(points, locale));
    paintDayStatuses(root, standing);

    const latestDay = Number(root.dataset.latestDay);
    root
      .querySelector<HTMLElement>('[data-today-done]')
      ?.toggleAttribute('hidden', !standing.readDays.has(latestDay));
    const rows = [
      ...root.querySelectorAll<HTMLElement>('[data-challenge-day]'),
    ];
    // The most recent missed days first: they are the ones still fresh.
    const missed = rows
      .filter(
        (row) =>
          standing.statusOf(Number(row.dataset.challengeDay)) === 'missed'
      )
      .reverse()
      .slice(0, PENDING_LIMIT);
    for (const row of rows) row.hidden = !missed.includes(row);
    // Only an edition that releases day by day has late days (and a grace save to spend).
    const dailyRelease = root.dataset.dailyRelease === 'true';
    if (dailyRelease) {
      for (const row of missed) {
        const meta = row.querySelector<HTMLElement>('[data-pending-meta]');
        if (!meta) continue;
        const half =
          lateDayValue(standing.grace, Number(row.dataset.challengeDay)) ===
          'half';
        meta.textContent = fillTemplate(
          half ? messages.pendingMetaHalf : messages.pendingMeta,
          { date: meta.dataset.date ?? '' }
        );
      }
    }
    showGraceNotice(
      root,
      dailyRelease && !standing.grace.used && missed.length > 0
        ? 'available'
        : null
    );
    root
      .querySelector<HTMLElement>('[data-pending-section]')
      ?.toggleAttribute('hidden', missed.length === 0);

    if (points === 0) return setStat('position', NO_VALUE);
    const ranking = await loadRanking().catch(() => null);
    setStat(
      'position',
      ranking?.me
        ? fillTemplate(messages.positionValue, {
            position: ranking.me.position,
          })
        : NO_VALUE
    );
  }

  void refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
}
