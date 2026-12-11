import type { PublicChallengeDto } from '@ancla/contracts';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { challengeApi } from '../../api';
import { useMessages } from '../../hooks';

export type ContentState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; challenge: PublicChallengeDto };

interface ChallengeContentValue {
  state: ContentState;
  reload: () => void;
}

const ChallengeContentContext = createContext<ChallengeContentValue | null>(
  null
);

/** The active edition and its days, loaded once for the whole app (D-63: through the BFF). */
export function ChallengeContentProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const { locale } = useMessages();
  const [state, setState] = useState<ContentState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // `attempt` is the reload trigger: bumping it runs the effect again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    challengeApi
      .loadContent(locale)
      .then((challenge) => {
        if (!cancelled) setState({ status: 'ready', challenge });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [locale, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  const value = useMemo(() => ({ state, reload }), [state, reload]);
  return (
    <ChallengeContentContext.Provider value={value}>
      {children}
    </ChallengeContentContext.Provider>
  );
}

export function useChallengeContent(): ChallengeContentValue {
  const value = useContext(ChallengeContentContext);
  if (!value)
    throw new Error('useChallengeContent needs a ChallengeContentProvider');
  return value;
}
