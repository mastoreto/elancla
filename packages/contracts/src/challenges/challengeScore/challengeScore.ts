import type { ChallengeDevotionalKind } from "../challengeConstants";
import type { ChallengeDevotionalTranslation } from "../challengeDevotionalSnapshot";

/** Points for reading an article (D-62). A stand-alone quiz day has no reading. */
export const READING_POINTS = 10;
/** Points for answering a quiz, stand-alone or at the end of an article. */
export const QUIZ_POINTS = 5;
/** Points for each answer that matches the question's `correctIndex`. */
export const CORRECT_ANSWER_POINTS = 5;

export interface ScoreContent {
  kind: ChallengeDevotionalKind;
  /** The questions in the language the answers were given in (see `pickQuizForLocale`). */
  quiz: readonly { correctIndex: number }[] | undefined;
}

export interface ScoreProgress {
  /** A progress row exists only when the day was read or its quiz answered. */
  readAt: Date | string | null | undefined;
  quizAnswers: readonly number[] | null | undefined;
}

export interface ProgressScore {
  /** 1 when an article was read, else 0. */
  readings: 0 | 1;
  /** 1 when the quiz was answered, else 0. */
  quizzes: 0 | 1;
  correctAnswers: number;
  points: number;
}

const NO_SCORE: ProgressScore = {
  readings: 0,
  quizzes: 0,
  correctAnswers: 0,
  points: 0,
};

/**
 * The questions to grade against: the participant's language, or the church's primary one when
 * the devotional lacks it. Answers are option positions, so they must be graded in the language
 * they were given in (the order of the options can differ between translations).
 */
export function pickQuizForLocale(
  translations: Readonly<Record<string, ChallengeDevotionalTranslation>>,
  locale: string,
  defaultLocale: string,
): ScoreContent["quiz"] {
  return translations[locale]?.quiz ?? translations[defaultLocale]?.quiz;
}

/**
 * The points of one participant on one day (D-62). Pure, so the Android app can use it too.
 * Answered quiz = at least one answer sent; answers beyond the questions are ignored.
 */
export function scoreProgress(
  content: ScoreContent,
  progress: ScoreProgress,
): ProgressScore {
  if (!progress.readAt) return NO_SCORE;
  const readings = content.kind === "article" ? 1 : 0;
  const answers = progress.quizAnswers ?? [];
  const questions = content.quiz ?? [];
  if (questions.length === 0 || answers.length === 0) {
    return {
      ...NO_SCORE,
      readings,
      points: readings * READING_POINTS,
    };
  }
  const correctAnswers = questions.filter(
    (question, index) => answers[index] === question.correctIndex,
  ).length;
  return {
    readings,
    quizzes: 1,
    correctAnswers,
    points:
      readings * READING_POINTS +
      QUIZ_POINTS +
      correctAnswers * CORRECT_ANSWER_POINTS,
  };
}
