/*
 * The local reminders of the challenge (D-64): for each reminder (hour and minutes), one
 * notification per remaining day of the edition on the device's clock. They are dated (not a daily
 * repeat) so that reading today's day can drop today's and nothing is ever scheduled outside the
 * edition's period.
 */

/** Keeps the schedule well inside what the OS accepts for pending notifications. */
const MAX_REMINDERS = 64;
const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface ReminderSlot {
  /** 0-23, device clock. */
  hour: number;
  minute: number;
}

export interface ReminderPlanInput {
  now: Date;
  /** The reminders switched on; their order picks the text of each. */
  reminders: readonly ReminderSlot[];
  /** First and last day of the edition, `YYYY-MM-DD`. */
  startsOn: string;
  endsOn: string;
  /** Today's reading is done: today's reminders are skipped. */
  readToday: boolean;
}

export interface PlannedReminder {
  date: Date;
  /** Index in `reminders`, to choose that reminder's text. */
  position: number;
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
export function planReminders(input: ReminderPlanInput): PlannedReminder[] {
  const first = parseCalendarDate(input.startsOn);
  const last = parseCalendarDate(input.endsOn);
  if (!first || !last) return [];
  const planned: PlannedReminder[] = [];
  for (
    let day = first;
    day <= last && planned.length < MAX_REMINDERS;
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  ) {
    if (input.readToday && isSameDay(day, input.now)) continue;
    input.reminders.forEach((reminder, position) => {
      const date = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        reminder.hour,
        reminder.minute
      );
      if (date > input.now && planned.length < MAX_REMINDERS)
        planned.push({ date, position });
    });
  }
  return planned.sort((a, b) => a.date.getTime() - b.date.getTime());
}
