/*
 * Wall-clock time of an IANA zone <-> instants, with `Intl` only. The CRM edits dates in the zone
 * of the organization (`datetime-local` has no zone) and the API stores them as instants.
 */

const LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const MS_PER_SECOND = 1000;
const MS_PER_HOUR = 3_600_000;
/** Zone rules change at most every few months: an offset a day away brackets any transition. */
const TRANSITION_PROBE_MS = 24 * MS_PER_HOUR;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;
  // Throws a RangeError for a zone that does not exist.
  const created = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  formatters.set(timeZone, created);
  return created;
}

interface LocalFields {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function localFieldsOf(instantMs: number, timeZone: string): LocalFields {
  const fields: Record<string, number> = {};
  for (const { type, value } of formatterFor(timeZone).formatToParts(
    instantMs,
  )) {
    fields[type] = Number(value);
  }
  return fields as unknown as LocalFields;
}

const pad = (value: number, length = 2): string =>
  String(value).padStart(length, "0");

/** Milliseconds the zone is ahead of UTC at that instant. */
function offsetAt(instantMs: number, timeZone: string): number {
  const { year, month, day, hour, minute, second } = localFieldsOf(
    instantMs,
    timeZone,
  );
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  return localAsUtc - Math.floor(instantMs / MS_PER_SECOND) * MS_PER_SECOND;
}

/** The instant formatted as `YYYY-MM-DDTHH:mm` in the zone (the value of a `datetime-local`). */
export function isoToZonedLocal(iso: string, timeZone: string): string {
  const instantMs = Date.parse(iso);
  if (Number.isNaN(instantMs)) throw new RangeError(`Invalid instant: ${iso}`);
  const { year, month, day, hour, minute } = localFieldsOf(instantMs, timeZone);
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

function parseLocal(local: string): number {
  const match = LOCAL_PATTERN.exec(local);
  if (!match) throw new RangeError(`Invalid local date and time: ${local}`);
  const [year, month, day, hour, minute] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const ms = Date.UTC(year, month - 1, day, hour, minute);
  const roundTrip = new Date(ms).toISOString().slice(0, 16);
  if (roundTrip !== local) {
    throw new RangeError(`Invalid local date and time: ${local}`);
  }
  return ms;
}

/**
 * The instant (ISO 8601 in UTC) at which the zone's clock reads `local` (`YYYY-MM-DDTHH:mm`).
 * Around a change of time, like Temporal's "compatible" rule: a time that happens twice (clocks go
 * back) is the earlier instant, and one that never happens (clocks go forward) is read with the
 * offset from before the change, so it lands later.
 */
export function zonedLocalToIso(local: string, timeZone: string): string {
  const localAsUtc = parseLocal(local);
  const offsets = [
    offsetAt(localAsUtc - TRANSITION_PROBE_MS, timeZone),
    offsetAt(localAsUtc + TRANSITION_PROBE_MS, timeZone),
  ];
  const candidates = offsets.map((offset) => localAsUtc - offset);
  const valid = candidates.filter(
    (candidate) =>
      isoToZonedLocal(new Date(candidate).toISOString(), timeZone) === local,
  );
  const chosen =
    valid.length > 0 ? Math.min(...valid) : (candidates[0] as number);
  return new Date(chosen).toISOString();
}
