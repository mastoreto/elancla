/** The questions one attempt was served, at the level it was assigned. */
export interface ServedQuiz {
  level: number;
  questionIds: readonly string[];
}

export interface RepetitionRate {
  level: number;
  /** Attempts that were served at this level. */
  attempts: number;
  /** Share of a quiz that two people of the level share, on average (0 to 1); null with < 2 attempts. */
  rate: number | null;
}

/**
 * The real repetition of a day by level (plan 1.14): how much of their quiz two people at the same
 * level share, averaged over every pair. With `served[q]` people given question q, the pairs that
 * share it are C(served, 2), so the average overlap is their sum over C(attempts, 2) pairs; divided
 * by the quiz size it is the share (the plan's target is at most 0.3). Sorted by level.
 */
export function repetitionByLevel(
  quizzes: readonly ServedQuiz[],
): RepetitionRate[] {
  const byLevel = new Map<number, ServedQuiz[]>();
  for (const quiz of quizzes) {
    byLevel.set(quiz.level, [...(byLevel.get(quiz.level) ?? []), quiz]);
  }
  return [...byLevel.entries()]
    .sort(([a], [b]) => a - b)
    .map(([level, group]) => ({ level, ...rateOf(group) }));
}

function rateOf(group: readonly ServedQuiz[]): {
  attempts: number;
  rate: number | null;
} {
  const attempts = group.length;
  const pairs = (attempts * (attempts - 1)) / 2;
  const quizSize =
    group.reduce((sum, quiz) => sum + quiz.questionIds.length, 0) / attempts;
  if (pairs === 0 || quizSize === 0) return { attempts, rate: null };
  const served = new Map<string, number>();
  for (const quiz of group) {
    for (const id of quiz.questionIds)
      served.set(id, (served.get(id) ?? 0) + 1);
  }
  let sharedPairs = 0;
  for (const count of served.values()) sharedPairs += (count * (count - 1)) / 2;
  return { attempts, rate: sharedPairs / pairs / quizSize };
}
