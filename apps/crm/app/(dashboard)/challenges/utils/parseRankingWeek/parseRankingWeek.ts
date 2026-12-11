/** The week of `?semana=3`; `undefined` (the whole edition) when it is missing or not a week. */
export function parseRankingWeek(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const week = Number(value);
  return Number.isInteger(week) && week >= 1 ? week : undefined;
}
