import type { ChurchMeDto } from '@ancla/contracts';
import { useCallback, useEffect, useState } from 'react';
import { ChallengeApiError, challengeApi } from '../../../../api';

const NOT_FOUND = 404;

export type MyChurchState =
  | { status: 'loading' }
  /** Churches are switched off on the server (the kill switch): nothing to show. */
  | { status: 'disabled' }
  | { status: 'ready'; me: ChurchMeDto | null };

/** The participant's church and admin role, with a way to load them again after a change. */
export function useMyChurch(): {
  state: MyChurchState;
  reload: () => Promise<void>;
} {
  const [state, setState] = useState<MyChurchState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      setState({ status: 'ready', me: await challengeApi.loadMyChurch() });
    } catch (error) {
      if (error instanceof ChallengeApiError && error.status === NOT_FOUND)
        setState({ status: 'disabled' });
      // Offline: keep what is on screen.
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { state, reload };
}
