interface RankedEntry {
  position: number;
  points: number;
}

/** How many points the participant needs to reach the place right above, when it is listed. */
export function rankingGap(
  top: readonly RankedEntry[],
  me: RankedEntry,
): RankedEntry | null {
  const above = top
    .filter((entry) => entry.position < me.position)
    .sort((a, b) => b.position - a.position)[0];
  if (!above) return null;
  return { position: above.position, points: above.points - me.points };
}
