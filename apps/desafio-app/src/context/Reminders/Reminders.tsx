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
  EMPTY_REMINDER_PREFS,
  loadReminderPrefs,
  type ReminderPrefs,
  saveReminderPrefs,
  syncReminders,
} from '../../notifications';
import { challengeDays } from '../../utils/challengeDays';
import { useChallengeContent } from '../ChallengeContent';
import { useParticipant } from '../Participant';

interface RemindersValue {
  prefs: ReminderPrefs;
  /** `false` while there is no active edition: nothing can be scheduled. */
  hasPeriod: boolean;
  update: (prefs: ReminderPrefs) => Promise<void>;
}

const RemindersContext = createContext<RemindersValue | null>(null);

/**
 * The daily reminders (D-64): keeps the saved choices and re-plans the local notifications whenever
 * the edition, the progress or the choice changes (reading today's day drops today's reminder).
 */
export function RemindersProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const { messages } = useMessages();
  const { state } = useChallengeContent();
  const { progress, loaded } = useParticipant();
  const [prefs, setPrefs] = useState<ReminderPrefs>(EMPTY_REMINDER_PREFS);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  useEffect(() => {
    void loadReminderPrefs()
      .then((saved) => setPrefs(saved ?? EMPTY_REMINDER_PREFS))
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
  const publishKey = devotionals.map((item) => item.publishAt).join('|');
  const {
    remindersTitle,
    notificationTitle,
    notificationBody,
    notificationBody2,
    notificationBody3,
    releaseNotificationTitle,
    releaseNotificationBody,
  } = messages.participant;
  const ready = prefsLoaded && loaded && state.status !== 'loading';

  useEffect(() => {
    if (!ready) return;
    void syncReminders({
      prefs,
      period: startsOn && endsOn ? { startsOn, endsOn } : null,
      publishAts: publishKey ? publishKey.split('|') : [],
      readToday: readLatest,
      texts: {
        title: notificationTitle,
        bodies: [notificationBody, notificationBody2, notificationBody3],
        releaseTitle: releaseNotificationTitle,
        releaseBody: releaseNotificationBody,
        channelName: remindersTitle,
      },
    }).catch(() => undefined);
  }, [
    ready,
    prefs,
    startsOn,
    endsOn,
    readLatest,
    publishKey,
    notificationTitle,
    notificationBody,
    notificationBody2,
    notificationBody3,
    releaseNotificationTitle,
    releaseNotificationBody,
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
