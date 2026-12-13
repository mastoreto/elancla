/** Fewer seconds than this to answer the whole quiz is not reading it. */
export const QUIZ_FLAG_MIN_SECONDS = 15;
/** Using this share of the time limit (or more) with no leave looks like looking answers up. */
export const QUIZ_FLAG_NEAR_FULL_RATIO = 0.9;
/** An answer may arrive this long after the limit (network) before it counts as late. */
export const QUIZ_SUBMIT_GRACE_SECONDS = 30;

export type QuizFlagReason = "too_fast" | "late" | "near_full_time_no_leaves";

const MS_PER_SECOND = 1000;

/**
 * Why an attempt looks irregular, for the CRM to review (plan 1.14: a modified client could hide
 * its leaves, so the server cannot rely on them alone). `null` when it looks fine. The most
 * telling reason wins.
 */
export function flagQuizAttempt(input: {
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date;
  leaves: number;
}): QuizFlagReason | null {
  const limitMs = input.expiresAt.getTime() - input.startedAt.getTime();
  const tookMs = input.submittedAt.getTime() - input.startedAt.getTime();
  if (tookMs > limitMs + QUIZ_SUBMIT_GRACE_SECONDS * MS_PER_SECOND) {
    return "late";
  }
  if (tookMs < QUIZ_FLAG_MIN_SECONDS * MS_PER_SECOND) return "too_fast";
  if (input.leaves === 0 && tookMs >= limitMs * QUIZ_FLAG_NEAR_FULL_RATIO) {
    return "near_full_time_no_leaves";
  }
  return null;
}
