const MS_PER_MINUTE = 60_000;

interface CountdownTargetInput {
  devotionals: readonly { state: "published" | "next"; publishAt: string }[];
  /** The edition's first day, `YYYY-MM-DD`. */
  startsOn: string;
  /** The church's time zone, where `startsOn` begins. */
  timezone: string;
}

/** Minutes `timeZone` is ahead of UTC at `instant` (negative west of Greenwich). */
function zoneOffsetMinutes(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(instant));
  const value = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value);
  const wallClock = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  );
  return Math.round((wallClock - instant) / MS_PER_MINUTE);
}

/** The instant a calendar day starts (00:00) in `timeZone`. */
export function zonedMidnight(date: string, timeZone: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const asUtc = Date.UTC(year, month - 1, day);
  const guess = asUtc - zoneOffsetMinutes(asUtc, timeZone) * MS_PER_MINUTE;
  // A second pass settles the offset when a DST change falls between the guess and midnight.
  return new Date(asUtc - zoneOffsetMinutes(guess, timeZone) * MS_PER_MINUTE);
}

/**
 * When the countdown of an edition about to start ends: the first scheduled release, or the
 * edition's first day at midnight on the church's clock when nothing is scheduled yet.
 */
export function countdownTarget({
  devotionals,
  startsOn,
  timezone,
}: CountdownTargetInput): Date {
  const releases = devotionals
    .filter((item) => item.state === "next")
    .map((item) => Date.parse(item.publishAt));
  if (releases.length > 0) return new Date(Math.min(...releases));
  return zonedMidnight(startsOn, timezone);
}
