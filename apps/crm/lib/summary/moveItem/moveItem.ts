/**
 * Moves `id` to where `targetId` is. Locked items keep their position: only the others shift around
 * them. Moving a locked item, or onto one, does nothing.
 */
export function moveItem<Id extends string>(
  order: readonly Id[],
  locked: readonly string[],
  id: Id,
  targetId: Id,
): Id[] {
  const free = order.filter((item) => !locked.includes(item));
  const from = free.indexOf(id);
  const to = free.indexOf(targetId);
  if (from < 0 || to < 0) return [...order];
  free.splice(from, 1);
  free.splice(to, 0, id);

  let next = 0;
  return order.map((item) => (locked.includes(item) ? item : (free[next++] as Id)));
}

/** The closest item before (`-1`) or after (`1`) `id` that can trade places with it. */
export function neighbourOf<Id extends string>(
  order: readonly Id[],
  locked: readonly string[],
  id: Id,
  step: -1 | 1,
): Id | undefined {
  const free = order.filter((item) => !locked.includes(item));
  const index = free.indexOf(id);
  return index < 0 ? undefined : free[index + step];
}
