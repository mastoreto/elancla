/**
 * Groups episodes by season keeping the order they come in (newest first), so the newest season
 * leads. Episodes without a season go in one group at the end.
 */
export function groupEpisodesBySeason<T extends { season: number | null }>(
  episodes: readonly T[]
): { season: number | null; episodes: T[] }[] {
  const groups = new Map<number | null, T[]>();
  for (const episode of episodes) {
    const group = groups.get(episode.season);
    if (group) group.push(episode);
    else groups.set(episode.season, [episode]);
  }
  const ordered = [...groups].map(([season, items]) => ({
    season,
    episodes: items,
  }));
  return [
    ...ordered.filter((group) => group.season !== null),
    ...ordered.filter((group) => group.season === null),
  ];
}
