import {
  CORRECT_ANSWER_POINTS,
  QUIZ_POINTS,
  READING_POINTS,
} from "../challengeScore";

interface QuizStatsInput {
  entries: readonly { day: number; quizAnswers: readonly number[] | null }[];
  /** Days whose content is an article (a reading worth points). */
  articleDays: ReadonlySet<number>;
  totalPoints: number;
}

export interface QuizStats {
  quizzes: number;
  answered: number;
  right: number;
}

/**
 * Quizzes done, questions answered and right answers. The app never holds the answer keys of past
 * quizzes, so the right answers come back out of the points: they are what readings and quizzes
 * do not explain (`scoreProgress`).
 */
export function quizStats({
  entries,
  articleDays,
  totalPoints,
}: QuizStatsInput): QuizStats {
  const quizEntries = entries.filter((entry) => entry.quizAnswers !== null);
  const readings = entries.filter((entry) => articleDays.has(entry.day)).length;
  const answered = quizEntries.reduce(
    (sum, entry) => sum + (entry.quizAnswers?.length ?? 0),
    0,
  );
  const leftover =
    totalPoints - readings * READING_POINTS - quizEntries.length * QUIZ_POINTS;
  const right = Math.min(
    answered,
    Math.max(0, Math.floor(leftover / CORRECT_ANSWER_POINTS)),
  );
  return { quizzes: quizEntries.length, answered, right };
}
