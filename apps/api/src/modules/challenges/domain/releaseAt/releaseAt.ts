import type { ChallengeReleaseMode } from "@ancla/contracts";

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;
/** Enough passes for the offset to settle across a daylight-saving jump. */
const OFFSET_PASSES = 2;

export interface ReleaseEdition {
  /** `@db.Date` value: UTC midnight of the first day. */
  startsOn: Date;
  releaseMode: ChallengeReleaseMode;
  releaseHour: number;
}

/** Offset (ms) of `timezone` from UTC at `instant`: positive east of Greenwich. */
function zoneOffset(timezone: string, instant: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, Number(value)]),
  );
  const wallAsUtc = Date.UTC(
    parts.year as number,
    (parts.month as number) - 1,
    parts.day as number,
    parts.hour as number,
    parts.minute as number,
    parts.second as number,
  );
  return wallAsUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant at which the wall clock of `timezone` reads `hour:00` on the given UTC-midnight date. */
function wallClockInstant(date: Date, hour: number, timezone: string): Date {
  const wallAsUtc = date.getTime() + hour * 60 * MS_PER_MINUTE;
  let instant = new Date(wallAsUtc);
  for (let pass = 0; pass < OFFSET_PASSES; pass++) {
    instant = new Date(wallAsUtc - zoneOffset(timezone, instant));
  }
  return instant;
}

/**
 * When a day of an edition becomes visible: DAILY releases day N on `startsOn + N - 1`,
 * ALL_AT_START releases every day on `startsOn`, always at `releaseHour` of the church time zone.
 * A day also needs a live revision; this only answers "from when".
 */
export function releaseAt(
  edition: ReleaseEdition,
  day: number,
  timezone: string,
): Date {
  const offsetDays = edition.releaseMode === "DAILY" ? day - 1 : 0;
  const date = new Date(edition.startsOn.getTime() + offsetDays * MS_PER_DAY);
  return wallClockInstant(date, edition.releaseHour, timezone);
}
