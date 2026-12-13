/*
 * The local reminders of the challenge (D-64): one notification per remaining day of the edition,
 * at the chosen hour on the device's clock. They are dated (not a daily repeat) so that reading
 * today's day can drop today's and nothing is ever scheduled outside the edition's period.
 */

/** Keeps the schedule well inside what the OS accepts for pending notifications. */
const MAX_REMINDERS = 64;
const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface ReminderPlanInput {
  now: Date;
  /** 0-23, device clock. */
  hour: number;
  /** First and last day of the edition, `YYYY-MM-DD`. */
  startsOn: string;
  endsOn: string;
  /** Today's reading is done: today's reminder is skipped. */
  readToday: boolean;
}

function parseCalendarDate(value: string): Date | null {
  const match = CALENDAR_DATE.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** The moments to notify, in order. Empty outside the edition's period. */
export function planReminders(input: ReminderPlanInput): Date[] {
  const first = parseCalendarDate(input.startsOn);
  const last = parseCalendarDate(input.endsOn);
  if (!first || !last) return [];
  const reminders: Date[] = [];
  for (
    let day = first;
    day <= last && reminders.length < MAX_REMINDERS;
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  ) {
    const trigger = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      input.hour
    );
    if (trigger <= input.now) continue;
    if (input.readToday && isSameDay(day, input.now)) continue;
    reminders.push(trigger);
  }
  return reminders;
}
