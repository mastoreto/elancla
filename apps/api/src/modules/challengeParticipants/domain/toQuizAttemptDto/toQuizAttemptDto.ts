import {
  halvePoints,
  QUIZ_LEAVE_PENALTY,
  type QuizAttemptDto,
} from "@ancla/contracts";
import {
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
}

const MS_PER_SECOND = 1000;

/** What else the DTO needs besides the attempt; an object so later flags do not become positional. */
export interface QuizAttemptExtras {
  /** The day was completed late after the grace save was spent: its quiz points count half. */
  halved?: boolean;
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
      leaves: attempt.leaves.length,
      level: attempt.level,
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
