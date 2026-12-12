import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { loadRanking } from 'src/scripts/challengeApi';
import { PARTICIPANT_CHANGED_EVENT } from 'src/scripts/participantEvents';

interface RankingMessages {
  rankingAnonymous: string;
  rankingPoints: string;
  rankingEmpty: string;
  rankingMe: string;
  rankingNoPoints: string;
  rankingError: string;
}

const TOTAL = 'total';

const fill = (
  template: string,
  values: Record<string, string | number>
): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match)
  );

/** The top 10 of the chosen week (or the total) and the visitor's own place. */
export function initRankingCard(root: HTMLElement): void {
  const messages = JSON.parse(root.dataset.messages ?? '{}') as RankingMessages;
  const locale = root.dataset.locale ?? 'es';
  const select = root.querySelector<HTMLSelectElement>('[data-ranking-week]');
  const list = root.querySelector<HTMLElement>('[data-ranking-list]');
  const template =
    root.querySelector<HTMLTemplateElement>('[data-ranking-row]');
  const status = root.querySelector<HTMLElement>('[data-ranking-status]');
  const me = root.querySelector<HTMLElement>('[data-ranking-me]');
  // Only the answer to the latest choice may paint: a slow one must not overwrite a newer one.
  let requestId = 0;

  const say = (text: string | null) => {
    if (!status) return;
    status.textContent = text ?? '';
    status.hidden = text === null;
  };
  const selectedWeek = (): number | undefined => {
    const value = select?.value ?? root.dataset.currentWeek ?? TOTAL;
    return value === TOTAL ? undefined : Number(value);
  };

  function renderRow(entry: {
    position: number;
    name: string | null;
    points: number;
  }): Node | null {
    const row = template?.content.firstElementChild?.cloneNode(true);
    if (!(row instanceof HTMLElement)) return null;
    const set = (selector: string, text: string) => {
      const element = row.querySelector<HTMLElement>(selector);
      if (element) element.textContent = text;
    };
    set('[data-position]', String(entry.position));
    set('[data-name]', entry.name ?? messages.rankingAnonymous);
    set(
      '[data-points]',
      fill(messages.rankingPoints, {
        points: formatPoints(entry.points, locale),
      })
    );
    return row;
  }

  async function refresh(): Promise<void> {
    const current = ++requestId;
    const ranking = await loadRanking(selectedWeek()).catch(() => null);
    if (current !== requestId || !list || !me) return;
    if (!ranking) {
      list.replaceChildren();
      me.hidden = true;
      say(messages.rankingError);
      return;
    }
    list.replaceChildren(
      ...ranking.top.flatMap((entry) => renderRow(entry) ?? [])
    );
    say(ranking.top.length === 0 ? messages.rankingEmpty : null);
    me.textContent = ranking.me
      ? fill(messages.rankingMe, {
          position: ranking.me.position,
          points: formatPoints(ranking.me.points, locale),
        })
      : messages.rankingNoPoints;
    me.hidden = false;
  }

  select?.addEventListener('change', () => void refresh());
  void refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
}
