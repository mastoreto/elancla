export type MoveDirection = "up" | "down";

/** The ids with `id` one place earlier or later; the same order when it is already at the edge. */
export function moveCategory(
  ids: readonly string[],
  id: string,
  direction: MoveDirection,
): string[] {
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) return [...ids];
  const next = [...ids];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}
