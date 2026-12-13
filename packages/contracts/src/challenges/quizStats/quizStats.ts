interface QuizStatsInput {
  entries: readonly { day: number; quizAnswered: boolean }[];
  /** Days whose content is an article (a reading worth points). */
  articleDays: ReadonlySet<number>;
}

export interface QuizStats {
  /** Quizzes answered: graded by the server or, before it, on the device. */
  quizzes: number;
  /** Articles read. */
  readings: number;
}

/**
 * Quizzes answered and articles read. Right answers are not counted here: the server grades the
 * quizzes (plan 1.14) and a hit is worth 5, 7 or 10 by level, so they no longer come out of the
 * points.
 */
export function quizStats({ entries, articleDays }: QuizStatsInput): QuizStats {
  return {
    quizzes: entries.filter((entry) => entry.quizAnswered).length,
    readings: entries.filter((entry) => articleDays.has(entry.day)).length,
  };
}
