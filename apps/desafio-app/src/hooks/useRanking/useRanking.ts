import type { PublicChallengeRankingDto } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { challengeApi } from '../../api';

export type RankingState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; ranking: PublicChallengeRankingDto };

/**
 * The ranking of a week (`null` = the whole edition). `undefined` waits: the week is not decided
 * yet. `refreshKey` reloads it (the participant's points, after a new reading).
 */
export function useRanking(
  week: number | null | undefined,
  refreshKey: number,
  /** `church` = only the participant's own church (plan 1.15). */
  scope: 'all' | 'church' = 'all'
): RankingState {
  const [state, setState] = useState<RankingState>({ status: 'loading' });

  // biome-ignore lint/correctness/useExhaustiveDependencies: `refreshKey` is the reload trigger
  useEffect(() => {
    if (week === undefined) return;
    let cancelled = false;
    setState({ status: 'loading' });
    (scope === 'church'
      ? challengeApi.loadChurchRanking(week ?? undefined)
      : challengeApi.loadRanking(week ?? undefined)
    )
      .then((ranking) => {
        if (cancelled) return;
        setState(ranking ? { status: 'ready', ranking } : { status: 'error' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [week, refreshKey, scope]);

  return state;
}
