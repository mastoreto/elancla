import { QUIZ_LEAVE_MIN_AWAY_MS } from "@ancla/contracts";

/** More leaves than this in one attempt are not stored: the quiz is already at 0 points. */
export const QUIZ_MAX_LEAVES = 40;

/**
 * Adds a leave unless it repeats the previous one (the same absence reported twice, or two
 * signals less than a second apart) or the attempt is full of them. Returns `null` when nothing
 * is added.
 */
export function addQuizLeave(leaves: readonly Date[], at: Date): Date[] | null {
  const last = leaves[leaves.length - 1];
  if (last && at.getTime() - last.getTime() < QUIZ_LEAVE_MIN_AWAY_MS) {
    return null;
  }
  if (leaves.length >= QUIZ_MAX_LEAVES) return null;
  return [...leaves, at];
}
