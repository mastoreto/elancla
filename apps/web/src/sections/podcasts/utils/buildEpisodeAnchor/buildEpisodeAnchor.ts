/**
 * The URL fragment of an episode (it has no page of its own, the show lists it): `t2e5` for
 * season 2 episode 5, `e5` when it has no season, `null` when it has no number to tell it apart.
 */
export function buildEpisodeAnchor(
  season: number | null,
  number: number | null
): string | null {
  if (number === null) return null;
  return season === null ? `e${number}` : `t${season}e${number}`;
}
