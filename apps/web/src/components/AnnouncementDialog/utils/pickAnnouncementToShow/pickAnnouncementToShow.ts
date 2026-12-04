/**
 * The announcement to open: the first of `ids` (already ordered by priority) that the visitor has
 * not closed, or `null` when every one was closed.
 */
export function pickAnnouncementToShow(
  ids: readonly string[],
  dismissed: ReadonlySet<string> | readonly string[]
): string | null {
  const closed = new Set(dismissed);
  return ids.find((id) => !closed.has(id)) ?? null;
}
