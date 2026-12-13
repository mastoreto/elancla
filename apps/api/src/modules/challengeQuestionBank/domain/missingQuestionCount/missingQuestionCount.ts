import { QUESTION_BANK_TARGET_PER_LEVEL } from "@ancla/contracts";

/**
 * How many questions a level still needs to reach the target. Pending and approved count (the
 * pastoral has not rejected them); discarded ones do not, so discarding makes room for new ones.
 */
export function missingQuestionCount(
  pending: number,
  approved: number,
  target: number = QUESTION_BANK_TARGET_PER_LEVEL,
): number {
  return Math.max(0, target - pending - approved);
}
