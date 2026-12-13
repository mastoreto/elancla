import type {
  ParticipantProgressDto,
  PublicChallengeRankingDto,
} from '@ancla/contracts';
import { formatPoints } from '@ancla/contracts/challenges/quizFairPlay';
import { loadProgress, loadRanking } from 'src/scripts/challengeApi';
import { fillTemplate } from 'src/utils/fillTemplate';

interface ArchivedMessages {
  anonymous: string;
  /** "{points} pts". */
  points: string;
  /** "{position}.º". */
  position: string;
}

/**
 * Fills the ended edition's "Hoy": the visitor's final standing and the podium. A visitor who
 * never read keeps the dashes; without points nobody is on the podium and it stays hidden.
 */
export function initArchivedPage(root: HTMLElement): void {
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(
    root.dataset.messages ?? '{}'
  ) as ArchivedMessages;
  const setStat = (name: string, text: string): void => {
    const element = root.querySelector(`[data-archived-stat="${name}"]`);
    if (element) element.textContent = text;
  };

  function paintStanding(
    progress: ParticipantProgressDto | null,
    ranking: PublicChallengeRankingDto | null
  ): void {
    if (progress && progress.entries.length > 0) {
      const days = new Set(progress.entries.map((entry) => entry.day));
      setStat('days', String(days.size));
      setStat('points', formatPoints(progress.points.total, locale));
    }
    if (ranking?.me)
      setStat(
        'place',
        fillTemplate(messages.position, { position: ranking.me.position })
      );
  }

  function paintPodium(ranking: PublicChallengeRankingDto | null): void {
    const section = root.querySelector<HTMLElement>('[data-final-ranking]');
    const top = ranking?.top ?? [];
    if (!section || top.length === 0) return;
    for (const row of section.querySelectorAll<HTMLElement>(
      '[data-podium-place]'
    )) {
      const entry = top[Number(row.dataset.podiumPlace) - 1];
      if (!entry) continue;
      const name = row.querySelector('[data-podium-name]');
      const points = row.querySelector('[data-podium-points]');
      if (name) name.textContent = entry.name ?? messages.anonymous;
      if (points)
        points.textContent = fillTemplate(messages.points, {
          points: formatPoints(entry.points, locale),
        });
      row.hidden = false;
    }
    section.hidden = false;
  }

  void Promise.all([
    loadProgress().catch(() => null),
    loadRanking().catch(() => null),
  ]).then(([progress, ranking]) => {
    paintStanding(progress, ranking);
    paintPodium(ranking);
  });
}
