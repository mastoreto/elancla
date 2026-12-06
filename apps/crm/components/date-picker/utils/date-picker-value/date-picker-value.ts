import { format, isValid, parse } from "date-fns";
import { es } from "date-fns/locale";

/** Which part of a moment the picker edits; values keep the native input formats. */
export type DatePickerMode = "date" | "datetime" | "time";

export interface DateTimeParts {
  /** `yyyy-MM-dd`, or empty. */
  date: string;
  /** `HH:mm`, or empty. */
  time: string;
}

const DATE_FORMAT = "yyyy-MM-dd";
const DISPLAY_DATE_FORMAT = "d MMM yyyy";
const DATE_LENGTH = 10;
const TIME_LENGTH = 5;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d/;
/** Time a datetime takes when only the day is picked: mid-morning reads as "that day". */
export const DEFAULT_TIME = "09:00";

/** A `yyyy-MM-dd` value (or the date part of a datetime) as a local Date. */
export function parseDateValue(value: string): Date | undefined {
  if (value.length < DATE_LENGTH) return undefined;
  const date = parse(value.slice(0, DATE_LENGTH), DATE_FORMAT, new Date());
  return isValid(date) ? date : undefined;
}

export function toDateValue(date: Date): string {
  return format(date, DATE_FORMAT);
}

function normalizeTime(value: string): string {
  return TIME_PATTERN.test(value) ? value.slice(0, TIME_LENGTH) : "";
}

/** Splits a picker value into its date and time parts, whatever the mode. */
export function splitValue(value: string, mode: DatePickerMode): DateTimeParts {
  if (mode === "time") return { date: "", time: normalizeTime(value) };
  const [date = "", time = ""] = value.split("T");
  const validDate = parseDateValue(date) ? date.slice(0, DATE_LENGTH) : "";
  return { date: validDate, time: mode === "datetime" ? normalizeTime(time) : "" };
}

/** Joins the parts back into the value format of the mode; a lone time in datetime lands on today. */
export function joinValue(parts: DateTimeParts, mode: DatePickerMode, today = new Date()): string {
  if (mode === "time") return parts.time;
  if (mode === "date") return parts.date;
  if (!parts.date && !parts.time) return "";
  return `${parts.date || toDateValue(today)}T${parts.time || DEFAULT_TIME}`;
}

/** Human label for the trigger (`6 dic 2026, 19:30`), or null when there is no valid value. */
export function formatDisplayValue(value: string, mode: DatePickerMode): string | null {
  const { date, time } = splitValue(value, mode);
  if (mode === "time") return time || null;
  const parsed = parseDateValue(date);
  if (!parsed) return null;
  const day = format(parsed, DISPLAY_DATE_FORMAT, { locale: es });
  return time ? `${day}, ${time}` : day;
}
