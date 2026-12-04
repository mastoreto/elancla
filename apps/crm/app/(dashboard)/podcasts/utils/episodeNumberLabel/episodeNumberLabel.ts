/** "T2 · E5", "E5" (no season), "T2" (no number); `null` when neither is set. */
export function episodeNumberLabel(season: number | null, number: number | null): string | null {
  const parts = [season === null ? null : `T${season}`, number === null ? null : `E${number}`];
  const label = parts.filter(Boolean).join(" · ");
  return label === "" ? null : label;
}
