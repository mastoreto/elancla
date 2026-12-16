/** Reminders per person, as in the site (`CHALLENGE_REMINDERS_MAX`). */
export const REMINDERS_MAX = 3;
/** Minutes are picked in steps of five. */
export const MINUTE_STEP = 5;
const MINUTES_PER_HOUR = 60;
const LAST_HOUR = 23;
const LEGACY_REMINDER_ID = 'legacy';

export interface Reminder {
  id: string;
  /** 0-23, the device's clock. */
  hour: number;
  /** 0-55 in steps of five. */
  minute: number;
  enabled: boolean;
}

export interface ReminderPrefs {
  reminders: Reminder[];
  /** The separate "today's devotional is out" notice. */
  releaseNotice: boolean;
}

export const EMPTY_REMINDER_PREFS: ReminderPrefs = {
  reminders: [],
  releaseNotice: false,
};

function isInteger(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function parseReminder(value: unknown): Reminder | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, hour, minute, enabled } = value as Record<string, unknown>;
  if (typeof id !== 'string' || id.length === 0) return null;
  if (!isInteger(hour, 0, LAST_HOUR)) return null;
  if (!isInteger(minute, 0, MINUTES_PER_HOUR - MINUTE_STEP)) return null;
  if (minute % MINUTE_STEP !== 0 || typeof enabled !== 'boolean') return null;
  return { id, hour, minute, enabled };
}

/**
 * What was saved on the device: the current shape, or the single `{ enabled, hour }` reminder of
 * the older app versions (it becomes the first reminder). `null` when there is nothing usable.
 */
export function parseReminderPrefs(value: unknown): ReminderPrefs | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  if (Array.isArray(record.reminders)) {
    const reminders = record.reminders
      .map(parseReminder)
      .filter((reminder): reminder is Reminder => reminder !== null)
      .slice(0, REMINDERS_MAX);
    return { reminders, releaseNotice: record.releaseNotice === true };
  }
  if (
    typeof record.enabled === 'boolean' &&
    isInteger(record.hour, 0, LAST_HOUR)
  ) {
    return {
      reminders: [
        {
          id: LEGACY_REMINDER_ID,
          hour: record.hour,
          minute: 0,
          enabled: record.enabled,
        },
      ],
      releaseNotice: false,
    };
  }
  return null;
}
