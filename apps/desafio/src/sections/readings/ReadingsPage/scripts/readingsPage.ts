import {
  normalizeSearch,
  type ReadingsFilter,
} from '@ancla/contracts/challenges/challengeSearch';
import { loadStanding, type Standing } from 'src/scripts/loadStanding';
import { PARTICIPANT_CHANGED_EVENT } from 'src/scripts/participantEvents';
import { fillTemplate } from 'src/utils/fillTemplate';
import { pluralize } from 'src/utils/pluralize';

interface ReadingsMessages {
  progress: string;
  percent: string;
  weekMeta: string;
  weekCompleteMeta: string;
  quizzesCount: string;
  quizzesCountOne: string;
  badgeToday: string;
  badgeRead: string;
  badgeQuizDone: string;
  badgeQuizPending: string;
  badgeMissed: string;
}

type RowState = 'pending' | 'today' | 'done' | 'read' | 'missed';

const percentOf = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;
const dayOf = (row: HTMLElement): number => Number(row.dataset.challengeDay);

/** Marks what the visitor read, folds the finished weeks and filters the index. */
export function initReadingsPage(root: HTMLElement): void {
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ReadingsMessages;
  const locale = root.dataset.locale ?? 'es';
  const totalDays = Number(root.dataset.totalDays);
  const rows = [...root.querySelectorAll<HTMLElement>('[data-challenge-day]')];
  const weeks = [...root.querySelectorAll<HTMLElement>('[data-week]')];
  const search = root.querySelector<HTMLInputElement>('[data-readings-search]');
  const filterButtons = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-filter]'),
  ];
  const opened = new Set<HTMLElement>();
  let filter: ReadingsFilter = 'all';
  let readDays: ReadonlySet<number> = new Set();

  const set = (selector: string, text: string, scope: ParentNode = root) => {
    const element = scope.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };

  function rowState(row: HTMLElement, standing: Standing): RowState {
    const day = dayOf(row);
    const status = standing.statusOf(day);
    if (status === 'today') return 'today';
    if (status === 'missed') return 'missed';
    if (status !== 'read') return 'pending';
    const quizAnswered = standing.progress?.entries.some(
      (entry) => entry.day === day && entry.quizAnswers !== null
    );
    return row.dataset.hasQuiz === 'true' && !quizAnswered ? 'read' : 'done';
  }

  function badgeOf(state: RowState, hasQuiz: boolean): string {
    if (state === 'today') return messages.badgeToday;
    if (state === 'missed') return messages.badgeMissed;
    if (state === 'read') return messages.badgeQuizPending;
    if (state === 'done')
      return hasQuiz ? messages.badgeQuizDone : messages.badgeRead;
    return '';
  }

  function paintRows(standing: Standing): void {
    for (const row of rows) {
      const state = rowState(row, standing);
      const link = row.querySelector<HTMLElement>('[data-row-state]');
      if (link) link.dataset.rowState = state;
      set(
        '[data-row-badge]',
        badgeOf(state, row.dataset.hasQuiz === 'true'),
        row
      );
    }
  }

  function paintWeek(week: HTMLElement, standing: Standing): void {
    const weekRows = rows.filter((row) => week.contains(row));
    const size = Number(week.dataset.weekSize);
    const read = weekRows.filter((row) => readDays.has(dayOf(row))).length;
    const quizzes =
      standing.progress?.entries.filter(
        (entry) =>
          entry.quizAnswers !== null &&
          weekRows.some((row) => dayOf(row) === entry.day)
      ).length ?? 0;
    week.dataset.complete = String(size > 0 && read === size);
    // A week not out yet keeps its "Desde el …" line.
    if (week.dataset.weekFuture !== 'true')
      set(
        '[data-week-meta]',
        fillTemplate(messages.weekMeta, {
          read,
          total: size,
          range: week.dataset.weekRange ?? '',
        }),
        week
      );
    const quizzesText = fillTemplate(
      pluralize(locale, quizzes, {
        one: messages.quizzesCountOne,
        other: messages.quizzesCount,
      }),
      { count: quizzes }
    );
    set(
      '[data-week-bar-meta]',
      fillTemplate(messages.weekCompleteMeta, {
        read,
        total: size,
        quizzes: quizzesText,
      }),
      week
    );
  }

  function paint(standing: Standing): void {
    readDays = standing.readDays;
    const percent = percentOf(readDays.size, totalDays);
    set(
      '[data-readings-progress]',
      fillTemplate(messages.progress, { read: readDays.size, total: totalDays })
    );
    set('[data-readings-percent]', fillTemplate(messages.percent, { percent }));
    const bar = root.querySelector<HTMLElement>('[data-readings-bar]');
    if (bar) bar.style.width = `${percent}%`;
    root
      .querySelector('[data-readings-meter]')
      ?.setAttribute('aria-valuenow', String(readDays.size));
    const unread = rows.filter((row) => !readDays.has(dayOf(row))).length;
    set('[data-filter-count]', unread > 0 ? ` · ${unread}` : '');
    paintRows(standing);
    for (const week of weeks) paintWeek(week, standing);
    applyFilter();
  }

  function rowMatches(row: HTMLElement, needle: string): boolean {
    if (filter === 'pending' && readDays.has(dayOf(row))) return false;
    if (filter === 'quiz' && row.dataset.hasQuiz !== 'true') return false;
    return normalizeSearch(row.dataset.search ?? '').includes(needle);
  }

  function showWeek(week: HTMLElement, narrowed: boolean): boolean {
    const hasItems = rows.some((row) => week.contains(row) && !row.hidden);
    const folded = !narrowed && week.dataset.complete === 'true';
    const bar = week.querySelector<HTMLElement>('[data-week-bar]');
    if (bar) bar.hidden = !folded;
    week
      .querySelector('[data-week-heading]')
      ?.toggleAttribute('hidden', folded);
    week
      .querySelector('[data-week-list]')
      ?.toggleAttribute('hidden', folded && !opened.has(week));
    for (const locked of week.querySelectorAll<HTMLElement>(
      '[data-locked-row]'
    ))
      locked.hidden = narrowed;
    week.hidden = narrowed && !hasItems;
    return hasItems;
  }

  function applyFilter(): void {
    const needle = normalizeSearch(search?.value ?? '');
    const narrowed = needle !== '' || filter !== 'all';
    for (const row of rows) row.hidden = !rowMatches(row, needle);
    const shown = weeks.filter((week) => showWeek(week, narrowed)).length;
    root
      .querySelector<HTMLElement>('[data-readings-empty]')
      ?.toggleAttribute('hidden', !narrowed || shown > 0);
  }

  for (const week of weeks) {
    const bar = week.querySelector<HTMLButtonElement>('[data-week-bar]');
    bar?.addEventListener('click', () => {
      if (opened.has(week)) opened.delete(week);
      else opened.add(week);
      bar.setAttribute('aria-expanded', String(opened.has(week)));
      applyFilter();
    });
  }
  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      filter = (button.dataset.filter as ReadingsFilter) ?? 'all';
      for (const other of filterButtons)
        other.setAttribute('aria-pressed', String(other === button));
      applyFilter();
    });
  }
  search?.addEventListener('input', applyFilter);

  const refresh = (): void => void loadStanding(root).then(paint);
  refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, refresh);
}
