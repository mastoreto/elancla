import type { PublicChallengeRankingEntryDto } from '@ancla/contracts';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { rankingGap } from '@ancla/contracts/challenges/rankingGap';
import {
  loadChurchRanking,
  loadMyChurch,
  loadRanking,
} from 'src/scripts/challengeApi';
import { PARTICIPANT_CHANGED_EVENT } from 'src/scripts/participantEvents';
import { fillTemplate } from 'src/utils/fillTemplate';

interface RankingMessages {
  anonymous: string;
  points: string;
  empty: string;
  noPoints: string;
  error: string;
  gap: string;
  leader: string;
  noChurch: string;
}

const TOTAL = 'total';
const PODIUM_SIZE = 3;
const TINTS = 3;

/** The podium and the top 10 of the chosen period, with the visitor's own place. */
export function initRankingPage(root: HTMLElement): void {
  const messages = JSON.parse(root.dataset.messages ?? '{}') as RankingMessages;
  const locale = root.dataset.locale ?? 'es';
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-period]')];
  const list = root.querySelector<HTMLElement>('[data-ranking-list]');
  const template =
    root.querySelector<HTMLTemplateElement>('[data-ranking-row]');
  const status = root.querySelector<HTMLElement>('[data-ranking-status]');
  const meBar = root.querySelector<HTMLElement>('[data-ranking-me]');
  const scopeBar = root.querySelector<HTMLElement>('[data-ranking-scope-tabs]');
  const scopeTabs = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-scope]'),
  ];
  // Only the answer to the latest choice may paint: a slow one must not overwrite a newer one.
  let requestId = 0;

  const say = (text: string | null) => {
    if (!status) return;
    status.textContent = text ?? '';
    status.hidden = text === null;
  };
  const fill = (scope: ParentNode, selector: string, text: string) => {
    const element = scope.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };
  const nameOf = (entry: PublicChallengeRankingEntryDto) =>
    entry.name ?? messages.anonymous;
  const pointsOf = (points: number) =>
    fillTemplate(messages.points, { points: formatPoints(points, locale) });
  const churchScope = () =>
    scopeTabs.some(
      (tab) =>
        tab.dataset.scope === 'church' &&
        tab.getAttribute('aria-selected') === 'true'
    );
  const selectedPeriod = (): number | undefined => {
    const value =
      tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')?.dataset
        .period ?? TOTAL;
    return value === TOTAL ? undefined : Number(value);
  };

  function paintEntry(
    element: HTMLElement,
    entry: PublicChallengeRankingEntryDto,
    isMe: boolean
  ): void {
    const name = nameOf(entry);
    fill(element, '[data-initial]', name.charAt(0).toLocaleUpperCase());
    fill(element, '[data-name]', name);
    fill(element, '[data-points]', pointsOf(entry.points));
    fill(element, '[data-position]', String(entry.position));
    element.dataset.me = String(isMe);
  }

  function renderRow(
    entry: PublicChallengeRankingEntryDto,
    index: number,
    isMe: boolean
  ): Node | null {
    const row = template?.content.firstElementChild?.cloneNode(true);
    if (!(row instanceof HTMLElement)) return null;
    paintEntry(row, entry, isMe);
    const avatar = row.querySelector<HTMLElement>('[data-initial]');
    if (avatar) avatar.dataset.tint = String(index % TINTS);
    return row;
  }

  function paintMe(
    top: readonly PublicChallengeRankingEntryDto[],
    me: { position: number; points: number } | undefined
  ): void {
    if (!meBar) return;
    meBar.hidden = false;
    fill(meBar, '[data-me-position]', me ? String(me.position) : '—');
    fill(meBar, '[data-me-points]', pointsOf(me?.points ?? 0));
    const above = me ? rankingGap(top, me) : null;
    fill(
      meBar,
      '[data-me-gap]',
      !me
        ? messages.noPoints
        : above
          ? fillTemplate(messages.gap, {
              position: above.position,
              points: formatPoints(above.points, locale),
            })
          : messages.leader
    );
  }

  async function refresh(): Promise<void> {
    const current = ++requestId;
    const week = selectedPeriod();
    const ranking = await (churchScope()
      ? loadChurchRanking(week)
      : loadRanking(week)
    ).catch(() => null);
    if (current !== requestId || !list) return;
    const places = root.querySelectorAll<HTMLElement>('[data-podium-place]');
    if (!ranking) {
      list.replaceChildren();
      for (const place of places) place.hidden = true;
      if (meBar) meBar.hidden = true;
      say(messages.error);
      return;
    }
    const { top, me } = ranking;
    const isMe = (entry: PublicChallengeRankingEntryDto) =>
      me !== undefined &&
      entry.position === me.position &&
      entry.points === me.points;
    for (const place of places) {
      const entry = top[Number(place.dataset.podiumPlace) - 1];
      place.hidden = !entry;
      if (entry) paintEntry(place, entry, isMe(entry));
    }
    list.replaceChildren(
      ...top
        .slice(PODIUM_SIZE)
        .flatMap((entry, index) => renderRow(entry, index, isMe(entry)) ?? [])
    );
    const noChurch = churchScope() && !ranking.churchName;
    say(
      noChurch ? messages.noChurch : top.length === 0 ? messages.empty : null
    );
    paintMe(top, me);
  }

  function select(tab: HTMLButtonElement): void {
    for (const other of tabs) {
      other.setAttribute('aria-selected', String(other === tab));
      other.tabIndex = other === tab ? 0 : -1;
    }
    void refresh();
  }

  for (const tab of tabs) tab.addEventListener('click', () => select(tab));
  // Arrow keys move between the periods, as in any tab list.
  root
    .querySelector('[role="tablist"]')
    ?.addEventListener('keydown', (event) => {
      const key = (event as KeyboardEvent).key;
      if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
      const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        tabs[
          (index + (key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
        ];
      if (!next) return;
      next.focus();
      select(next);
    });
  for (const tab of scopeTabs) {
    tab.addEventListener('click', () => {
      for (const other of scopeTabs) {
        other.setAttribute('aria-selected', String(other === tab));
        other.tabIndex = other === tab ? 0 : -1;
      }
      void refresh();
    });
  }
  // The church scope exists once churches are on (the kill switch answers 404 and hides it).
  void loadMyChurch()
    .then(() => {
      if (scopeBar) scopeBar.hidden = false;
    })
    .catch(() => undefined);
  void refresh();
  window.addEventListener(PARTICIPANT_CHANGED_EVENT, () => void refresh());
}
