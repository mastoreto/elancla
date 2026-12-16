import type { ChallengeReminderSettings } from '@ancla/contracts';

export type Reminder = ChallengeReminderSettings['reminders'][number];
export type ReminderSettings = ChallengeReminderSettings;

const PAD = 2;

/** `07:05`, the same way the hour and minute selects show it. */
export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(PAD, '0')}:${String(minute).padStart(PAD, '0')}`;
}

/** A switched-off reminder at a round hour, not saved until the person changes something. */
export function newReminder(id: string, hour: number): Reminder {
  return { id, hour, minute: 0, enabled: false };
}

export function addReminder(
  settings: ReminderSettings,
  reminder: Reminder,
  max: number
): ReminderSettings {
  if (settings.reminders.length >= max) return settings;
  return { ...settings, reminders: [...settings.reminders, reminder] };
}

export function updateReminder(
  settings: ReminderSettings,
  id: string,
  patch: Partial<Omit<Reminder, 'id'>>
): ReminderSettings {
  return {
    ...settings,
    reminders: settings.reminders.map((reminder) =>
      reminder.id === id ? { ...reminder, ...patch } : reminder
    ),
  };
}

export function removeReminder(
  settings: ReminderSettings,
  id: string
): ReminderSettings {
  return {
    ...settings,
    reminders: settings.reminders.filter((reminder) => reminder.id !== id),
  };
}

/** Whether anything is switched on, so the browser has to be subscribed to Web Push. */
export function needsPush(settings: ReminderSettings): boolean {
  return (
    settings.releaseNotice ||
    settings.reminders.some((reminder) => reminder.enabled)
  );
}

/** The switched-on times, earliest first: `07:00, 13:30`. */
export function activeTimes(settings: ReminderSettings): string {
  return settings.reminders
    .filter((reminder) => reminder.enabled)
    .map((reminder) => formatTime(reminder.hour, reminder.minute))
    .sort()
    .join(', ');
}
