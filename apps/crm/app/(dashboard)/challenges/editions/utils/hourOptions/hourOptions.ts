export interface HourOption {
  value: string;
  label: string;
}

/** One option per hour, `0` to `maxHour`: "06:00". */
export function buildHourOptions(maxHour: number): HourOption[] {
  return Array.from({ length: maxHour + 1 }, (_, hour) => ({
    value: String(hour),
    label: `${String(hour).padStart(2, "0")}:00`,
  }));
}
