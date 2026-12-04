import type { PostMoveDirection } from "../../types";

/** The ids with the one at `index` moved a step; the same list when it cannot move. */
export function movePostId(
  postIds: readonly string[],
  index: number,
  direction: PostMoveDirection,
): string[] {
  const target = direction === "up" ? index - 1 : index + 1;
  const next = [...postIds];
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next;
  const moved = next[index];
  const swapped = next[target];
  if (moved === undefined || swapped === undefined) return next;
  next[index] = swapped;
  next[target] = moved;
  return next;
}

export function removePostId(postIds: readonly string[], postId: string): string[] {
  return postIds.filter((id) => id !== postId);
}

/** Adds the id at the end unless it is already there or the list is full. */
export function addPostId(postIds: readonly string[], postId: string, maxCount: number): string[] {
  if (postIds.includes(postId) || postIds.length >= maxCount) return [...postIds];
  return [...postIds, postId];
}
