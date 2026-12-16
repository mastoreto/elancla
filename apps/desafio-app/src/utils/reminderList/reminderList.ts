import {
  MINUTE_STEP,
  REMINDERS_MAX,
  type Reminder,
  type ReminderPrefs,
} from '../../notifications/parseReminderPrefs';

const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const ID_RADIX = 36;

/** A switched-off reminder at a round hour; it only rings once the person turns it on. */
export function newReminder(hour: number): Reminder {
  const id = `${Date.now().toString(ID_RADIX)}${Math.random().toString(ID_RADIX).slice(2, 6)}`;
  return { id, hour, minute: 0, enabled: false };
}

export function addReminder(
  prefs: ReminderPrefs,
  reminder: Reminder
): ReminderPrefs {
  if (prefs.reminders.length >= REMINDERS_MAX) return prefs;
  return { ...prefs, reminders: [...prefs.reminders, reminder] };
}

export function updateReminder(
  prefs: ReminderPrefs,
  id: string,
  patch: Partial<Omit<Reminder, 'id'>>
): ReminderPrefs {
  return {
    ...prefs,
    reminders: prefs.reminders.map((reminder) =>
      reminder.id === id ? { ...reminder, ...patch } : reminder
    ),
  };
}

export function removeReminder(
  prefs: ReminderPrefs,
  id: string
): ReminderPrefs {
  return {
    ...prefs,
    reminders: prefs.reminders.filter((reminder) => reminder.id !== id),
  };
}

/** The hour moved by `delta`, wrapping around midnight. */
export function shiftHour(hour: number, delta: number): number {
  return (hour + delta + HOURS_PER_DAY) % HOURS_PER_DAY;
}

/** The minutes moved by `delta` steps of five, wrapping inside the hour. */
export function shiftMinute(minute: number, delta: number): number {
  const steps = MINUTES_PER_HOUR / MINUTE_STEP;
  const next = (minute / MINUTE_STEP + delta + steps) % steps;
  return next * MINUTE_STEP;
}

/** Whether anything is switched on. */
export function hasActiveNotice(prefs: ReminderPrefs): boolean {
  return (
    prefs.releaseNotice || prefs.reminders.some((reminder) => reminder.enabled)
  );
}

/** Everything switched off, keeping the times the person chose. */
export function switchAllOff(prefs: ReminderPrefs): ReminderPrefs {
  return {
    releaseNotice: false,
    reminders: prefs.reminders.map((reminder) => ({
      ...reminder,
      enabled: false,
    })),
  };
}

/** The switched-on times, earliest first: `07:00, 13:30`. */
export function activeTimes(prefs: ReminderPrefs): string {
  return prefs.reminders
    .filter((reminder) => reminder.enabled)
    .map(
      (reminder) =>
        `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}`
    )
    .sort()
    .join(', ');
}
