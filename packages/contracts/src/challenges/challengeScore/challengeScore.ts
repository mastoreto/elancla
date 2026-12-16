import type { ChallengeDevotionalKind } from "../challengeConstants";
import type { ChallengeDevotionalTranslation } from "../challengeDevotionalSnapshot";

/** Points for reading an article (D-62). A stand-alone quiz day has no reading. */
export const READING_POINTS = 10;
/** Points for answering a quiz, stand-alone or at the end of an article. */
export const QUIZ_POINTS = 5;
/**
 * Points for each correct answer by difficulty level (1, 2, 3): whoever reaches the hardest level
 * does not lose ground in the ranking for getting harder questions (plan 1.14).
 */
export const CORRECT_ANSWER_POINTS_BY_LEVEL = [5, 7, 10] as const;
/** Points for a correct answer at the first level (the only one until levels are assigned). */
export const CORRECT_ANSWER_POINTS = CORRECT_ANSWER_POINTS_BY_LEVEL[0];
/** What each time the participant leaves a quiz takes off: a question and a half. */
export const QUIZ_LEAVE_PENALTY = 7.5;
/** Points are stored doubled as integers, because the penalty is a half point. */
export const POINTS_STORAGE_FACTOR = 2;

export const toStoredPoints = (points: number): number =>
  Math.round(points * POINTS_STORAGE_FACTOR);
export const fromStoredPoints = (stored: number): number =>
  stored / POINTS_STORAGE_FACTOR;

/**
 * How a day was completed (the "salvada de gracia"): on time, covered by the one grace save, or
 * late after it was spent. A halved day counts half its reading and half its quiz.
 */
export type ChallengeRecoveryKind = "on_time" | "grace" | "halved";

/** Half of `points`, rounded down to a multiple of 0.5 (7.5 gives 3.5). */
export const halvePoints = (points: number): number => Math.floor(points) / 2;

/** Points for one correct answer at `level`; levels outside 1..3 are clamped. */
export function correctAnswerPoints(level: number): number {
  const index = Math.min(
    Math.max(Math.trunc(level), 1),
    CORRECT_ANSWER_POINTS_BY_LEVEL.length,
  );
  return CORRECT_ANSWER_POINTS_BY_LEVEL[index - 1] ?? CORRECT_ANSWER_POINTS;
}

export interface ScoreContent {
  kind: ChallengeDevotionalKind;
  /** The questions in the language the answers were given in (see `pickQuizForLocale`). */
  quiz: readonly { correctIndex: number }[] | undefined;
}

/** What scoring needs of a participant's quiz attempt of a day. */
export interface ScoredQuizAttempt {
  level: number;
  correctCount: number;
  /**
   * What the correct answers are worth together, when the questions had levels of their own (a
   * level that borrowed questions from its neighbour). Absent: every hit is worth the `level`'s.
   */
  correctPoints?: number | null;
  /** Questions with an answer (not left blank). */
  answeredCount: number;
  /** Times the participant left the quiz. */
  leaves: number;
  /** Graded: an attempt still open, or never sent, scores nothing. */
  submitted: boolean;
}

export interface ScoreProgress {
  /** A progress row exists only when the day was read or its quiz answered. */
  readAt: Date | string | null | undefined;
  /** Answers graded on the device (the app up to 0.2.2); ignored when there is an attempt. */
  quizAnswers: readonly number[] | null | undefined;
  /** The server-graded attempt; when there is one, it alone decides the quiz points. */
  quizAttempt?: ScoredQuizAttempt | null;
  /** How the day was completed; a `halved` day counts half. Absent: on time. */
  recovery?: ChallengeRecoveryKind | null;
}

export interface ProgressScore {
  /** 1 when an article was read, else 0. */
  readings: 0 | 1;
  /** 1 when the quiz was answered, else 0. */
  quizzes: 0 | 1;
  correctAnswers: number;
  /** Multiples of 0.5: the penalty for leaving a quiz is 7.5. */
  points: number;
  /** The day counted half (a late day after the grace save was spent). */
  halved: boolean;
}

const NO_SCORE: ProgressScore = {
  readings: 0,
  quizzes: 0,
  correctAnswers: 0,
  points: 0,
  halved: false,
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

export interface QuizAttemptScore {
  /** The quiz's points after the penalty, never below 0. */
  points: number;
  /** What the leaves took off before the floor (leaves x 7.5). */
  penalty: number;
}

/**
 * The quiz points of a server-graded attempt: 5 for answering (at least one answer), plus the
 * points of each correct answer (its question's level), minus 7.5 for each leave, never below 0.
 */
export function scoreQuizAttempt(attempt: ScoredQuizAttempt): QuizAttemptScore {
  const penalty = attempt.leaves * QUIZ_LEAVE_PENALTY;
  if (!attempt.submitted || attempt.answeredCount === 0) {
    return { points: 0, penalty };
  }
  const hits =
    attempt.correctPoints ??
    attempt.correctCount * correctAnswerPoints(attempt.level);
  const gross = QUIZ_POINTS + hits;
  return { points: Math.max(0, gross - penalty), penalty };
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
  const halved = progress.recovery === "halved";
  const full = scoreFullDay(content, progress);
  if (!halved) return full;
  // Reading and quiz are halved apart, so the quiz of the result screen adds up with the reading.
  const reading = full.readings * READING_POINTS;
  return {
    ...full,
    points: halvePoints(reading) + halvePoints(full.points - reading),
    halved: true,
  };
}

function scoreFullDay(
  content: ScoreContent,
  progress: ScoreProgress,
): ProgressScore {
  const readings = content.kind === "article" ? 1 : 0;
  const attempt = progress.quizAttempt;
  if (attempt) {
    const quizPoints = scoreQuizAttempt(attempt).points;
    const answered = attempt.submitted && attempt.answeredCount > 0;
    return {
      readings,
      quizzes: answered ? 1 : 0,
      correctAnswers: answered ? attempt.correctCount : 0,
      points: readings * READING_POINTS + quizPoints,
      halved: false,
    };
  }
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
    halved: false,
  };
}
