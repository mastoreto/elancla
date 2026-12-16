import {
  halvePoints,
  QUIZ_LEAVE_PENALTY,
  type QuizAttemptDto,
} from "@ancla/contracts";
import {
  type OpenOutcome,
  parseStoredAnswers,
  parseStoredQuestions,
  toQuizResult,
  toServedQuestions,
} from "../gradeQuizAttempt";

export interface QuizAttemptSource {
  id: string;
  level: number;
  questions: unknown;
  answers: unknown;
  startedAt: Date;
  expiresAt: Date;
  submittedAt: Date | null;
  leaves: readonly Date[];
  /** Set when an administrator forgave the leaves: they no longer cost points. */
  forgivenAt?: Date | null;
}

const MS_PER_SECOND = 1000;

/** What an attempt shows besides its own columns; every unit adds its field here, never a flag. */
export interface QuizAttemptExtras {
  /** The day was completed late after the grace save was spent: its quiz points count half. */
  halved?: boolean;
  /** How the written answers were graded (plan 1.16); empty for a quiz without any. */
  openOutcomes?: readonly OpenOutcome[];
}

/** What the participant sees of an attempt: the open quiz without answers, or its graded result. */
export function toQuizAttemptDto(
  attempt: QuizAttemptSource,
  now: Date,
  extras: QuizAttemptExtras = {},
): QuizAttemptDto {
  const questions = parseStoredQuestions(attempt.questions);
  if (attempt.submittedAt) {
    const result = toQuizResult({
      questions,
      answers: parseStoredAnswers(attempt.answers),
      leaves: attempt.forgivenAt ? 0 : attempt.leaves.length,
      level: attempt.level,
      open: extras.openOutcomes,
    });
    return {
      status: "submitted",
      result: extras.halved
        ? { ...result, points: halvePoints(result.points), halved: true }
        : result,
    };
  }
  return {
    status: "open",
    attemptId: attempt.id,
    startedAt: attempt.startedAt.toISOString(),
    expiresAt: attempt.expiresAt.toISOString(),
    remainingSeconds: Math.max(
      0,
      Math.ceil((attempt.expiresAt.getTime() - now.getTime()) / MS_PER_SECOND),
    ),
    timeLimitSeconds: Math.round(
      (attempt.expiresAt.getTime() - attempt.startedAt.getTime()) /
        MS_PER_SECOND,
    ),
    level: attempt.level,
    leaves: attempt.leaves.length,
    penaltyPoints: attempt.leaves.length * QUIZ_LEAVE_PENALTY,
    questions: toServedQuestions(questions, attempt.level),
  };
}
