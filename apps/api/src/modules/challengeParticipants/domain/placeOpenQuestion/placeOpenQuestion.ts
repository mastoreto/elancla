import type { StoredQuizQuestion } from "../gradeQuizAttempt";

/**
 * Puts the open question into the quiz (plan 1.16): it takes the place of the hardest
 * multiple-choice question, the last one, so the quiz keeps its `count` questions and ends with the
 * written one. A quiz with room left just gets it at the end.
 */
export function placeOpenQuestion(
  questions: readonly StoredQuizQuestion[],
  open: StoredQuizQuestion,
  count: number,
): StoredQuizQuestion[] {
  const kept =
    questions.length >= count ? questions.slice(0, count - 1) : questions;
  return [...kept, open];
}
