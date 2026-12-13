import type { QuizResultDto } from "@ancla/contracts";
import { type StoredQuizQuestion, toQuizResult } from "../gradeQuizAttempt";

const isAnswerList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => Number.isInteger(item));

/**
 * The result of a day answered with the app up to 0.2.2, which graded on the device and sent its
 * answers: `null` when there are none. Graded here only to show it; such a day has no attempt, so
 * the new clients cannot play it again.
 */
export function toLegacyQuizResult(
  questions: readonly StoredQuizQuestion[],
  quizAnswers: unknown,
): QuizResultDto | null {
  if (!isAnswerList(quizAnswers) || quizAnswers.length === 0) return null;
  if (questions.length === 0) return null;
  return toQuizResult({
    questions,
    answers: questions.map((_, index) => quizAnswers[index] ?? null),
    leaves: 0,
    level: 1,
  });
}
