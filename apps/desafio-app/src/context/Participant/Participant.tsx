import type {
  ParticipantMeDto,
  ParticipantProgressDto,
} from '@ancla/contracts';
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

interface ParticipantValue {
  /** `true` once the first load finished (with or without a participant). */
  loaded: boolean;
  progress: ParticipantProgressDto | null;
  me: ParticipantMeDto | null;
  refresh: () => Promise<void>;
  /** Marks a day read (with the quiz answers, when it has a quiz). Throws when it cannot save. */
  markRead: (day: number, quizAnswers?: number[]) => Promise<void>;
  setMe: (me: ParticipantMeDto | null) => void;
  /** Forgets everything after the account was deleted. */
  reset: () => void;
}

const ParticipantContext = createContext<ParticipantValue | null>(null);

/** The device's participant: its progress and profile, shared by every screen. */
export function ParticipantProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const { locale } = useMessages();
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState<ParticipantProgressDto | null>(null);
  const [me, setMe] = useState<ParticipantMeDto | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [nextProgress, nextMe] = await Promise.all([
        challengeApi.loadProgress(),
        challengeApi.loadMe(),
      ]);
      setProgress(nextProgress);
      setMe(nextMe);
    } catch {
      // Offline: keep what the screens already have.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const markRead = useCallback(
    async (day: number, quizAnswers?: number[]) => {
      const next = await challengeApi.markDayRead(day, locale, quizAnswers);
      if (next) setProgress(next);
      else await refresh();
    },
    [locale, refresh]
  );

  const reset = useCallback(() => {
    setProgress(null);
    setMe(null);
  }, []);

  const value = useMemo(
    () => ({ loaded, progress, me, refresh, markRead, setMe, reset }),
    [loaded, progress, me, refresh, markRead, reset]
  );
  return (
    <ParticipantContext.Provider value={value}>
      {children}
    </ParticipantContext.Provider>
  );
}

export function useParticipant(): ParticipantValue {
  const value = useContext(ParticipantContext);
  if (!value) throw new Error('useParticipant needs a ParticipantProvider');
  return value;
}
