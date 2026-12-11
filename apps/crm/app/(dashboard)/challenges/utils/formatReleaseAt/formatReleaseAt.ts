/** "10 ene 2027, 06:00" on the church's clock; "—" when the content has no day yet. */
export function formatReleaseAt(releaseAt: string | null, timezone: string): string {
  if (!releaseAt) return "—";
  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(releaseAt));
}
