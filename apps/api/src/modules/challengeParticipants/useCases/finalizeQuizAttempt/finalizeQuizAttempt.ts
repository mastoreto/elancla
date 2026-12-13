import {
  closeQuizAttempt,
  findQuizAttemptById,
  type QuizAttemptRow,
} from "../../data";
import {
  correctQuestionIds,
  flagQuizAttempt,
  gradeQuizAttempt,
  parseStoredQuestions,
  type QuizAnswers,
} from "../../domain";

/**
 * Grades an open attempt and closes it. The first grade stands: when it was closed in the
 * meantime (a double submit, or the time ran out and the answers arrive after) the stored attempt
 * is returned untouched.
 */
export async function finalizeQuizAttempt(input: {
  attempt: QuizAttemptRow;
  answers: QuizAnswers;
  submittedAt: Date;
  /** A blank attempt closed by the clock is not a sign of anything. */
  skipFlag?: boolean;
}): Promise<QuizAttemptRow> {
  const { attempt } = input;
  const questions = parseStoredQuestions(attempt.questions);
  const graded = gradeQuizAttempt({
    questions,
    answers: input.answers,
    leaves: attempt.leaves.length,
    level: attempt.level,
  });
  const closed = await closeQuizAttempt(
    attempt.id,
    {
      submittedAt: input.submittedAt,
      answers: [...input.answers],
      correctCount: graded.correctCount,
      correctPoints: graded.correctPoints,
      penaltyPoints: graded.penaltyStored,
      points: graded.pointsStored,
      flagReason: input.skipFlag
        ? null
        : flagQuizAttempt({
            startedAt: attempt.startedAt,
            expiresAt: attempt.expiresAt,
            submittedAt: input.submittedAt,
            leaves: attempt.leaves.length,
          }),
    },
    correctQuestionIds(questions, input.answers),
  );
  if (closed) {
    return {
      ...attempt,
      submittedAt: input.submittedAt,
      answers: [...input.answers],
      correctCount: graded.correctCount,
      correctPoints: graded.correctPoints,
    };
  }
  return (
    (await findQuizAttemptById(attempt.participantId, attempt.id)) ?? attempt
  );
}

/**
 * An attempt whose time ran out without an answer is closed as blank at its deadline: the day's
 * single attempt is spent and it scores nothing.
 */
export async function closeIfExpired(
  attempt: QuizAttemptRow,
  now: Date,
): Promise<QuizAttemptRow> {
  if (attempt.submittedAt || now < attempt.expiresAt) return attempt;
  const blank = parseStoredQuestions(attempt.questions).map(() => null);
  return finalizeQuizAttempt({
    attempt,
    answers: blank,
    submittedAt: attempt.expiresAt,
    skipFlag: true,
  });
}
