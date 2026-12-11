import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useMessages } from '../../hooks';
import {
  loadReminderPrefs,
  type ReminderPrefs,
  saveReminderPrefs,
  syncReminders,
} from '../../notifications';
import { challengeDays } from '../../utils/challengeDays';
import { useChallengeContent } from '../ChallengeContent';
import { useParticipant } from '../Participant';

interface RemindersValue {
  prefs: ReminderPrefs | null;
  /** `false` while there is no active edition: nothing can be scheduled. */
  hasPeriod: boolean;
  update: (prefs: ReminderPrefs) => Promise<void>;
}

const RemindersContext = createContext<RemindersValue | null>(null);

/**
 * The daily reminder (D-64): keeps the saved choice and re-plans the local notifications whenever
 * the edition, the progress or the choice changes (reading today's day drops today's reminder).
 */
export function RemindersProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const { messages } = useMessages();
  const { state } = useChallengeContent();
  const { progress, loaded } = useParticipant();
  const [prefs, setPrefs] = useState<ReminderPrefs | null>(null);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  useEffect(() => {
    void loadReminderPrefs()
      .then(setPrefs)
      .catch(() => undefined)
      .finally(() => setPrefsLoaded(true));
  }, []);

  const edition = state.status === 'ready' ? state.challenge.edition : null;
  const devotionals =
    state.status === 'ready' ? state.challenge.devotionals : [];
  const startsOn = edition?.startsOn ?? null;
  const endsOn = edition?.endsOn ?? null;
  const latestDay = challengeDays(devotionals).latestAvailableDay;
  const readLatest =
    latestDay > 0 &&
    (progress?.entries.some((entry) => entry.day === latestDay) ?? false);
  const { remindersTitle, notificationTitle, notificationBody } =
    messages.participant;
  const ready = prefsLoaded && loaded && state.status !== 'loading';

  useEffect(() => {
    if (!ready) return;
    void syncReminders({
      prefs,
      period: startsOn && endsOn ? { startsOn, endsOn } : null,
      readToday: readLatest,
      texts: {
        title: notificationTitle,
        body: notificationBody,
        channelName: remindersTitle,
      },
    }).catch(() => undefined);
  }, [
    ready,
    prefs,
    startsOn,
    endsOn,
    readLatest,
    notificationTitle,
    notificationBody,
    remindersTitle,
  ]);

  const update = useCallback(async (next: ReminderPrefs) => {
    await saveReminderPrefs(next);
    setPrefs(next);
  }, []);

  const value = useMemo(
    () => ({ prefs, hasPeriod: startsOn !== null, update }),
    [prefs, startsOn, update]
  );
  return (
    <RemindersContext.Provider value={value}>
      {children}
    </RemindersContext.Provider>
  );
}

export function useReminders(): RemindersValue {
  const value = useContext(RemindersContext);
  if (!value) throw new Error('useReminders needs a RemindersProvider');
  return value;
}
