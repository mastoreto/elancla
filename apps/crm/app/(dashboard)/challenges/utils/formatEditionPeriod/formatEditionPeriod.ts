const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

interface DayParts {
  year: string;
  month: number;
  day: number;
}

function parseDay(isoDate: string): DayParts {
  const [year = "", month = "", day = ""] = isoDate.split("-");
  return { year, month: Number(month), day: Number(day) };
}

const shortDay = ({ day, month }: DayParts): string => `${day} ${MONTHS[month - 1] ?? ""}`;

/** "13 ene – 23 ene 2027"; when the years differ each date carries its own. */
export function formatEditionPeriod(startsOn: string, endsOn: string): string {
  const start = parseDay(startsOn);
  const end = parseDay(endsOn);
  if (start.year === end.year) return `${shortDay(start)} – ${shortDay(end)} ${end.year}`;
  return `${shortDay(start)} ${start.year} – ${shortDay(end)} ${end.year}`;
}

/** "28 feb 2027". */
export function formatEditionDay(isoDate: string): string {
  const day = parseDay(isoDate);
  return `${shortDay(day)} ${day.year}`;
}
