/** The closed ids that still come in the page: those of announcements that ended are dropped. */
export function pruneDismissed(
  dismissed: readonly string[],
  currentIds: readonly string[]
): string[] {
  const current = new Set(currentIds);
  return [...new Set(dismissed)].filter((id) => current.has(id));
}
