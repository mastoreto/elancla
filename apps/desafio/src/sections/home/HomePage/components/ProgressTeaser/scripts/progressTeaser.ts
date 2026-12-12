import { summarizeAchievements } from '@ancla/contracts/challenges/challengeAchievements';
import { loadProgress } from 'src/scripts/challengeApi';
import { pluralize } from 'src/utils/pluralize';

const fill = (
  template: string,
  values: Record<string, string | number>
): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match)
  );

/** Shows how far the visitor got and marks the days they read in the list. */
export function initProgressTeaser(root: HTMLElement): void {
  void loadProgress()
    .then((progress) => {
      if (!progress || progress.entries.length === 0) return;
      const readDays = progress.entries.map((entry) => entry.day);
      for (const item of document.querySelectorAll<HTMLElement>(
        '[data-challenge-day]'
      )) {
        const mark = item.querySelector<HTMLElement>('[data-read-mark]');
        if (mark)
          mark.hidden = !readDays.includes(Number(item.dataset.challengeDay));
      }
      const summary = summarizeAchievements({
        readDays,
        latestAvailableDay: Number(root.dataset.latestDay),
        totalDays: Number(root.dataset.totalDays),
      });
      const text = root.querySelector<HTMLElement>('[data-teaser-text]');
      if (text) {
        text.textContent = fill(root.dataset.template ?? '', {
          read: new Set(readDays).size,
          total: root.dataset.totalDays ?? '',
          streak: fill(
            pluralize(root.dataset.locale ?? 'es', summary.currentStreak, {
              one: root.dataset.daysCountOne ?? '',
              other: root.dataset.daysCount ?? '',
            }),
            { count: summary.currentStreak }
          ),
        });
      }
    })
    .catch(() => undefined);
}
