import { summarizeAchievements } from '@ancla/contracts/challenges/challengeAchievements';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { loadProgress } from 'src/scripts/challengeApi';
import { PARTICIPANT_CHANGED_EVENT } from 'src/scripts/participantEvents';
import { pluralize } from 'src/utils/pluralize';

interface Templates {
  daysReadValue: string;
  daysCount: string;
  daysCountOne: string;
}

const fill = (
  template: string,
  values: Record<string, string | number>
): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match)
  );

/** Fills the stats, unlocks the achievements and shows the badge once the edition is complete. */
export function initProgressSummary(root: HTMLElement): void {
  const templates = JSON.parse(root.dataset.templates ?? '{}') as Templates;
  const totalDays = Number(root.dataset.totalDays);
  const locale = root.dataset.locale ?? 'es';
  const daysCount = (count: number): string =>
    fill(
      pluralize(locale, count, {
        one: templates.daysCountOne,
        other: templates.daysCount,
      }),
      { count }
    );

  const setStat = (name: string, text: string) => {
    const element = root.querySelector<HTMLElement>(`[data-stat="${name}"]`);
    if (element) element.textContent = text;
  };

  async function refresh(): Promise<void> {
    const progress = await loadProgress().catch(() => null);
    const entries = progress?.entries ?? [];
    const summary = summarizeAchievements({
      readDays: entries.map((entry) => entry.day),
      latestAvailableDay: Number(root.dataset.latestDay),
      totalDays,
      quizDays: entries
        .filter((entry) => entry.quizAnswered)
        .map((entry) => entry.day),
    });
    setStat(
      'read',
      fill(templates.daysReadValue, { read: entries.length, total: totalDays })
    );
    setStat('current', daysCount(summary.currentStreak));
    setStat('longest', daysCount(summary.longestStreak));
    setStat('points', formatPoints(progress?.points.total ?? 0, locale));
    const earned = new Set<string>(summary.achievements);
    for (const item of root.querySelectorAll<HTMLElement>(
      '[data-achievement]'
    )) {
      item.dataset.earned = String(earned.has(item.dataset.achievement ?? ''));
    }
    const complete = summary.challengeCompleted;
    for (const image of root.querySelectorAll<HTMLElement>('img')) {
      image.dataset.earned = String(complete);
    }
    root
      .querySelector<HTMLElement>('[data-badge-locked]')
      ?.toggleAttribute('hidden', complete);
    root
      .querySelector<HTMLElement>('[data-badge-earned]')
      ?.toggleAttribute('hidden', !complete);
  }

  void refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
}
