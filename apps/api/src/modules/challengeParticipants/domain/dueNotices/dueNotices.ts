import type { ChallengeReminder } from "@ancla/contracts";

const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;
/**
 * How late a reminder may still ring. The cron runs every five minutes, but GitHub schedules are
 * best effort and can slip by many minutes; past this window the moment is simply missed.
 */
export const REMINDER_GRACE_MINUTES = 30;
/** The "devotional is out" notice tolerates more delay: it is still news a couple of hours later. */
export const RELEASE_GRACE_MINUTES = 120;
export const RELEASE_SENT_KEY = "release";

/** What a subscription was already sent: reminder id to local date, `release` to a devotional. */
export type SentLog = Record<string, string>;

interface LocalClock {
  /** `YYYY-MM-DD` in the person's time zone. */
  date: string;
  minutesOfDay: number;
}

export function localClock(timezone: string, now: Date): LocalClock {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string): string =>
    parts.find((item) => item.type === type)?.value ?? "0";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    minutesOfDay:
      Number(part("hour")) * MINUTES_PER_HOUR + Number(part("minute")),
  };
}

/**
 * The reminders that ring now (in the person's time zone): enabled, inside their grace window and
 * not rung yet today. Returns each with its position, which picks the text variant.
 */
export function dueReminders(input: {
  reminders: readonly ChallengeReminder[];
  timezone: string;
  sent: SentLog;
  now: Date;
}): { reminder: ChallengeReminder; position: number; date: string }[] {
  const clock = localClock(input.timezone, input.now);
  return input.reminders.flatMap((reminder, position) => {
    if (!reminder.enabled) return [];
    const late =
      clock.minutesOfDay - (reminder.hour * MINUTES_PER_HOUR + reminder.minute);
    if (late < 0 || late >= REMINDER_GRACE_MINUTES) return [];
    if (input.sent[reminder.id] === clock.date) return [];
    return [{ reminder, position, date: clock.date }];
  });
}

/** Whether the release notice of a devotional is due: just released and not announced yet. */
export function isReleaseNoticeDue(input: {
  releaseAt: Date;
  devotionalId: string;
  sent: SentLog;
  now: Date;
}): boolean {
  const lateMs = input.now.getTime() - input.releaseAt.getTime();
  if (lateMs < 0 || lateMs >= RELEASE_GRACE_MINUTES * MS_PER_MINUTE)
    return false;
  return input.sent[RELEASE_SENT_KEY] !== input.devotionalId;
}

/** The stored log, or an empty one when it is not what this code wrote. */
export function parseSentLog(value: unknown): SentLog {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}
