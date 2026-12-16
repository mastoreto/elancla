import { achievementProgress } from '@ancla/contracts/challenges/achievementProgress';
import type { AchievementId } from '@ancla/contracts/challenges/challengeAchievements';
import { challengeWeeksIn } from '@ancla/contracts/challenges/challengeWeek';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { quizStats } from '@ancla/contracts/challenges/quizStats';
import {
  loadStanding,
  paintDayStatuses,
  type Standing,
} from 'src/scripts/loadStanding';
import { PARTICIPANT_CHANGED_EVENT } from 'src/scripts/participantEvents';
import { fillTemplate } from 'src/utils/fillTemplate';
import { pluralize } from 'src/utils/pluralize';
import { achievementDay } from '../utils/achievementMedals';

interface ProgressMessages {
  daysCount: string;
  daysCountOne: string;
  countValue: string;
  bestStreak: string;
  earnedCount: string;
  earnedOn: string;
  badgeLocked: string;
  badgeToGo: string;
  badgeEarned: string;
  halvedDays: string;
  halvedDaysOne: string;
}

const ACHIEVEMENTS_HASH = '#logros';

const percent = (part: number, total: number): string =>
  `${total > 0 ? Math.round((part / total) * 100) : 0}%`;

/** The visitor's stats and achievements, and the tabs between them. */
export function initProgressPage(root: HTMLElement): void {
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ProgressMessages;
  const locale = root.dataset.locale ?? 'es';
  const totalDays = Number(root.dataset.totalDays);
  const articleDays = new Set(
    JSON.parse(root.dataset.articleDays ?? '[]') as number[]
  );
  const count = (current: number, target: number): string =>
    fillTemplate(messages.countValue, { current, target });
  const daysCount = (value: number): string =>
    fillTemplate(
      pluralize(locale, value, {
        one: messages.daysCountOne,
        other: messages.daysCount,
      }),
      { count: value }
    );
  const setStat = (name: string, text: string): void => {
    const element = root.querySelector<HTMLElement>(`[data-stat="${name}"]`);
    if (element) element.textContent = text;
  };

  function paintWeeks(readDays: ReadonlySet<number>): void {
    for (const row of root.querySelectorAll<HTMLElement>(
      '[data-progress-week]'
    )) {
      const weekDays = JSON.parse(row.dataset.progressWeek ?? '[]') as number[];
      const read = weekDays.filter((day) => readDays.has(day)).length;
      const counter = row.querySelector<HTMLElement>('[data-week-count]');
      if (counter) counter.textContent = count(read, weekDays.length);
      const bar = row.querySelector<HTMLElement>('[data-week-bar]');
      if (!bar) continue;
      bar.style.width = percent(read, weekDays.length);
      bar.dataset.complete = String(read === weekDays.length);
    }
  }

  function paintGrace({ grace, halvedDays }: Standing): void {
    for (const state of root.querySelectorAll<HTMLElement>(
      '[data-grace-state]'
    ))
      state.hidden = (state.dataset.graceState === 'used') !== grace.used;
    const halved = root.querySelector<HTMLElement>('[data-grace-halved]');
    if (!halved) return;
    halved.hidden = halvedDays === 0;
    halved.textContent = fillTemplate(
      pluralize(locale, halvedDays, {
        one: messages.halvedDaysOne,
        other: messages.halvedDays,
      }),
      { count: halvedDays }
    );
  }

  function paintStats(standing: Standing): void {
    const { summary, readDays, progress } = standing;
    const stats = quizStats({ entries: progress?.entries ?? [], articleDays });
    setStat('current', daysCount(summary.currentStreak));
    setStat(
      'longest',
      fillTemplate(messages.bestStreak, {
        streak: daysCount(summary.longestStreak),
      })
    );
    setStat('read', count(readDays.size, totalDays));
    setStat('points', formatPoints(progress?.points.total ?? 0, locale));
    setStat('readings', String(stats.readings));
    setStat('quizzes', String(stats.quizzes));
    setStat(
      'weeks',
      count(summary.completedWeeks.length, challengeWeeksIn(totalDays))
    );
    paintWeeks(readDays);
    paintGrace(standing);
    paintDayStatuses(
      root.querySelector('[data-progress-panel="stats"]') ?? root,
      standing
    );
  }

  function paintBadge(standing: Standing): void {
    const complete = standing.summary.challengeCompleted;
    const medal = root.querySelector<HTMLElement>('[data-badge-medal]');
    if (medal) medal.dataset.earned = String(complete);
    const note = root.querySelector<HTMLElement>('[data-badge-note]');
    if (note)
      note.textContent = complete
        ? messages.badgeEarned
        : `${messages.badgeLocked} ${fillTemplate(messages.badgeToGo, {
            count: totalDays - standing.readDays.size,
          })}`;
    const bar = root.querySelector<HTMLElement>('[data-badge-bar]');
    if (bar) bar.style.width = percent(standing.readDays.size, totalDays);
  }

  function paintAchievements(standing: Standing): void {
    const { summary, readDays, progress } = standing;
    const earned = new Set<string>(summary.achievements);
    const quizDays = new Set(
      (progress?.entries ?? [])
        .filter((entry) => entry.quizAnswered)
        .map((entry) => entry.day)
    );
    const input = {
      readDays,
      longestStreak: summary.longestStreak,
      quizCount: quizDays.size,
      totalDays,
      graceUsed: standing.grace.used,
    };
    const cards = [...root.querySelectorAll<HTMLElement>('[data-achievement]')];
    for (const card of cards) {
      const id = card.dataset.achievement as AchievementId;
      const isEarned = earned.has(id);
      card.dataset.earned = String(isEarned);
      card.hidden = !isEarned;
      const day = achievementDay(id, { readDays, quizDays, totalDays });
      const when = card.querySelector<HTMLElement>('[data-achievement-when]');
      if (when)
        when.textContent = day ? fillTemplate(messages.earnedOn, { day }) : '';
      const next = root.querySelector<HTMLElement>(
        `[data-achievement-next="${id}"]`
      );
      if (!next) continue;
      // Spending the grace save loses constancy for good: it is no longer something to aim for.
      next.hidden = isEarned || (id === 'constancy' && standing.grace.used);
      const { current, target } = achievementProgress(id, input);
      const counter = next.querySelector<HTMLElement>(
        '[data-achievement-count]'
      );
      if (counter) counter.textContent = count(current, target);
      const bar = next.querySelector<HTMLElement>('[data-achievement-bar]');
      if (bar) bar.style.width = percent(current, target);
    }
    const earnedCount = cards.filter((card) => !card.hidden).length;
    root
      .querySelector('[data-achievements-none]')
      ?.toggleAttribute('hidden', earnedCount > 0);
    root
      .querySelector('[data-achievements-next]')
      ?.toggleAttribute('hidden', earnedCount === cards.length);
    const counter = root.querySelector<HTMLElement>('[data-earned-count]');
    if (counter)
      counter.textContent = fillTemplate(messages.earnedCount, {
        earned: earnedCount,
        total: cards.length,
      });
    paintBadge(standing);
  }

  const tabs = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-progress-tab]'),
  ];
  function showTab(name: string): void {
    for (const tab of tabs) {
      const selected = tab.dataset.progressTab === name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const panel of root.querySelectorAll<HTMLElement>(
      '[data-progress-panel]'
    ))
      panel.hidden = panel.dataset.progressPanel !== name;
    for (const title of root.querySelectorAll<HTMLElement>(
      '[data-progress-title]'
    ))
      title.hidden = title.dataset.progressTitle !== name;
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      const name = tab.dataset.progressTab ?? 'stats';
      showTab(name);
      history.replaceState(
        null,
        '',
        name === 'achievements' ? ACHIEVEMENTS_HASH : location.pathname
      );
    });
  }
  if (location.hash === ACHIEVEMENTS_HASH) showTab('achievements');

  const refresh = (): void =>
    void loadStanding(root).then((standing) => {
      paintStats(standing);
      paintAchievements(standing);
    });
  refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, refresh);
}
