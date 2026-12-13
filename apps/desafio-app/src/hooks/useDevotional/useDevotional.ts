import type { PublicDevotionalDto } from '@ancla/contracts';
import { useEffect, useState } from 'react';
import { challengeApi } from '../../api';
import { useMessages } from '../useMessages';

export type DevotionalState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'missing' }
  | { status: 'ready'; devotional: PublicDevotionalDto };

/** A published devotional with its body and quiz; `attempt` reloads it (a retry). */
export function useDevotional(
  slug: string | null,
  attempt = 0
): DevotionalState {
  const { locale } = useMessages();
  const [state, setState] = useState<DevotionalState>({ status: 'loading' });

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` is the reload trigger
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setState({ status: 'loading' });
    challengeApi
      .loadDevotional(slug, locale)
      .then((devotional) => {
        if (cancelled) return;
        setState(
          devotional ? { status: 'ready', devotional } : { status: 'missing' }
        );
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [slug, locale, attempt]);

  return state;
}
