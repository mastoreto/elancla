export interface QuestionUsage {
  id: string;
  devotionalId: string;
  level: number;
  prompt: string;
  timesServed: number;
  timesCorrect: number;
}

export interface HardQuestion extends QuestionUsage {
  /** 0 to 1: the share of servings answered wrong. */
  errorRate: number;
}

/**
 * The questions people miss the most, to calibrate the levels. A question with few servings is
 * left out (its rate is noise); ties go to the one served more, then to the older id so the list
 * does not shuffle between loads.
 */
export function rankHardQuestions(
  questions: readonly QuestionUsage[],
  options: { minServed: number; limit: number },
): HardQuestion[] {
  return questions
    .filter((question) => question.timesServed >= options.minServed)
    .map((question) => ({
      ...question,
      errorRate: Math.min(
        1,
        Math.max(0, 1 - question.timesCorrect / question.timesServed),
      ),
    }))
    .sort(
      (a, b) =>
        b.errorRate - a.errorRate ||
        b.timesServed - a.timesServed ||
        a.id.localeCompare(b.id),
    )
    .slice(0, options.limit);
}
