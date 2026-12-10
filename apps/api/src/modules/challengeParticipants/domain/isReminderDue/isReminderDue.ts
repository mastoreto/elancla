const HOURS_PER_DAY = 24;
/** A reminder never goes out twice the same day, even if the cron runs twice in the hour. */
const MIN_HOURS_BETWEEN_REMINDERS = 20;
const MS_PER_HOUR = 3_600_000;

export function hourIn(timezone: string, now: Date): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    hourCycle: "h23",
  }).format(now);
  return Number(hour) % HOURS_PER_DAY;
}

/** Whether the person's chosen hour is the current one in their time zone (D-64). */
export function isReminderDue(input: {
  reminderHour: number;
  timezone: string;
  lastSentAt: Date | null;
  now: Date;
}): boolean {
  if (hourIn(input.timezone, input.now) !== input.reminderHour) return false;
  if (!input.lastSentAt) return true;
  return (
    input.now.getTime() - input.lastSentAt.getTime() >=
    MIN_HOURS_BETWEEN_REMINDERS * MS_PER_HOUR
  );
}
