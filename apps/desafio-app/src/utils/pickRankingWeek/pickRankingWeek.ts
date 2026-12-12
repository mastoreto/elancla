interface PickRankingWeekInput {
  /** The edition's current week, or `null` before it starts. */
  currentWeek: number | null;
  /** `true` once every day of the edition is out. */
  editionEnded: boolean;
  /** The participant's points by week (1-based, as the API sends them). */
  pointsByWeek: Readonly<Record<string, number>>;
}

/**
 * The ranking period the screen opens on: the current week while the edition runs and the
 * participant has points in it; otherwise the latest week where they have points; otherwise the
 * whole edition (`null`). It never lands on an empty week the person has nothing in.
 */
export function pickRankingWeek({
  currentWeek,
  editionEnded,
  pointsByWeek,
}: PickRankingWeekInput): number | null {
  const weeksWithPoints = Object.entries(pointsByWeek)
    .filter(([, points]) => points > 0)
    .map(([week]) => Number(week))
    .filter((week) => Number.isInteger(week) && week > 0);
  if (
    !editionEnded &&
    currentWeek !== null &&
    weeksWithPoints.includes(currentWeek)
  )
    return currentWeek;
  return weeksWithPoints.length > 0 ? Math.max(...weeksWithPoints) : null;
}
