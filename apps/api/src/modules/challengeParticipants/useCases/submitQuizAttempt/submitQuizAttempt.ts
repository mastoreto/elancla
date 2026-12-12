import type { QuizAttemptDto, SubmitQuizBody } from "@ancla/contracts";
import { ValidationError } from "../../../../core/errors";
import { findQuizAttemptById, saveProgressRow } from "../../data";
import {
  clampReadAt,
  findInvalidAnswer,
  parseStoredQuestions,
  QuizAttemptNotFoundError,
  toQuizAttemptDto,
} from "../../domain";
import { finalizeQuizAttempt } from "../finalizeQuizAttempt";
import { loadEditionDays } from "../loadEditionDays";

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
  if (attempt.submittedAt) return toQuizAttemptDto(attempt, input.now);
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
  await markDayAsRead(input, graded.devotionalId);
  return toQuizAttemptDto(graded, input.now);
}

/** The first reading is kept; a day no longer in the active edition has nothing to mark. */
async function markDayAsRead(
  input: { organizationId: string; participantId: string; now: Date },
  devotionalId: string,
): Promise<void> {
  const { days } = await loadEditionDays(input.organizationId, input.now);
  const day = days.find((item) => item.devotionalId === devotionalId);
  if (!day) return;
  await saveProgressRow({
    participantId: input.participantId,
    devotionalId,
    readAt: clampReadAt(undefined, day.releaseAt, input.now),
    quizAnswers: undefined,
  });
}
