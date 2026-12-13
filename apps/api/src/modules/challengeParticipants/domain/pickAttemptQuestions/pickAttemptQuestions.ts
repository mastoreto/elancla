import type { ChallengeDevotionalTranslation } from "@ancla/contracts";
import type { StoredQuizQuestion } from "../gradeQuizAttempt";

export interface AttemptQuestions {
  /** The language the questions are in: the participant's, else the church's. */
  locale: string;
  questions: StoredQuizQuestion[];
}

/**
 * The questions a participant gets on a day: their language's quiz, or the church's primary
 * language's when the devotional lacks it. `null` when the day has no quiz at all.
 */
export function pickAttemptQuestions(
  translations: Readonly<Record<string, ChallengeDevotionalTranslation>>,
  locale: string,
  defaultLocale: string,
): AttemptQuestions | null {
  for (const candidate of [locale, defaultLocale]) {
    const quiz = translations[candidate]?.quiz;
    if (quiz && quiz.length > 0) {
      return {
        locale: candidate,
        questions: quiz.map((question) => ({
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          ...(question.explanation
            ? { explanation: question.explanation }
            : {}),
        })),
      };
    }
  }
  return null;
}
