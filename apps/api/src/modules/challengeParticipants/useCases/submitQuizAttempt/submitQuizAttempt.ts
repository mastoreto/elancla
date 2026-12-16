import type {
  ChallengeRecoveryKind,
  QuizAttemptDto,
  SubmitQuizBody,
} from "@ancla/contracts";
import { ValidationError } from "../../../../core/errors";
import { findProgressRow, findQuizAttemptById } from "../../data";
import {
  clampReadAt,
  findInvalidAnswer,
  parseStoredQuestions,
  QuizAttemptNotFoundError,
  toQuizAttemptDto,
} from "../../domain";
import { finalizeQuizAttempt } from "../finalizeQuizAttempt";
import { loadEditionDays } from "../loadEditionDays";
import { recordDayCompletion } from "../recordDayCompletion";

/**
 * Grades the quiz on the server and answers with the result, the correct answers and the
 * explanations. Sending it twice returns the first grade. It also marks the day as read: finishing
 * a quiz is reading its day. An answer after the time limit is graded as sent, but flagged.
 */
export async function submitQuizAttempt(input: {
  organizationId: string;
  participantId: string;
  attemptId: string;
  body: SubmitQuizBody;
  now: Date;
}): Promise<QuizAttemptDto> {
  const attempt = await findQuizAttemptById(
    input.participantId,
    input.attemptId,
  );
  if (!attempt) throw new QuizAttemptNotFoundError();
  if (attempt.submittedAt) {
    const row = await findProgressRow(
      input.participantId,
      attempt.devotionalId,
    );
    return toQuizAttemptDto(attempt, input.now, {
      halved: row?.recovery === "halved",
    });
  }
  const questions = parseStoredQuestions(attempt.questions);
  const invalid = findInvalidAnswer(questions, input.body.answers);
  if (invalid) {
    throw new ValidationError("The answers do not fit this quiz", [
      { path: "answers", message: invalid },
    ]);
  }
  const graded = await finalizeQuizAttempt({
    attempt,
    answers: input.body.answers,
    submittedAt: input.now,
  });
  const recovery = await markDayAsRead(input, graded.devotionalId);
  return toQuizAttemptDto(graded, input.now, {
    halved: recovery === "halved",
  });
}

/**
 * The first reading is kept; a day no longer in the active edition has nothing to mark. Returns
 * how the day counts, or `null` when it is not in the edition.
 */
async function markDayAsRead(
  input: { organizationId: string; participantId: string; now: Date },
  devotionalId: string,
): Promise<ChallengeRecoveryKind | null> {
  const { edition, days } = await loadEditionDays(
    input.organizationId,
    input.now,
  );
  const day = days.find((item) => item.devotionalId === devotionalId);
  if (!edition || !day) return null;
  const row = await recordDayCompletion({
    participantId: input.participantId,
    editionId: edition.id,
    days,
    day,
    readAt: clampReadAt(undefined, day.releaseAt, input.now),
    now: input.now,
  });
  return row.recovery;
}
