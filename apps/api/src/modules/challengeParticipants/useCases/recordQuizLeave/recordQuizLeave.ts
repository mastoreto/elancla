import { QUIZ_LEAVE_PENALTY, type QuizLeaveDto } from "@ancla/contracts";
import { findQuizAttemptById, replaceQuizLeaves } from "../../data";
import {
  addQuizLeave,
  QuizAttemptClosedError,
  QuizAttemptNotFoundError,
} from "../../domain";

/**
 * Records that the participant left the open quiz; each leave costs 7.5 points when it is graded.
 * Reports of the same absence (less than a second apart) are one leave.
 */
export async function recordQuizLeave(input: {
  participantId: string;
  attemptId: string;
  now: Date;
}): Promise<QuizLeaveDto> {
  const attempt = await findQuizAttemptById(
    input.participantId,
    input.attemptId,
  );
  if (!attempt) throw new QuizAttemptNotFoundError();
  if (attempt.submittedAt || input.now >= attempt.expiresAt) {
    throw new QuizAttemptClosedError();
  }
  const leaves = addQuizLeave(attempt.leaves, input.now);
  const stored = leaves
    ? (await replaceQuizLeaves(attempt.id, leaves)).leaves
    : attempt.leaves;
  return {
    leaves: stored.length,
    penaltyPoints: stored.length * QUIZ_LEAVE_PENALTY,
  };
}
