export const RANKING_TOTAL_VALUE = "total";

export interface RankingWeekOption {
  value: string;
  label: string;
}

/** "Total" followed by Semana 1…N, the choices of the ranking's week selector. */
export function rankingWeekOptions(weeks: number): RankingWeekOption[] {
  const perWeek = Array.from({ length: weeks }, (_, index) => ({
    value: String(index + 1),
    label: `Semana ${index + 1}`,
  }));
  return [{ value: RANKING_TOTAL_VALUE, label: "Total" }, ...perWeek];
}
