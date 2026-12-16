import type { QuizAnswers, StoredQuizQuestion } from "../gradeQuizAttempt";

/** Everybody starts here. */
export const FIRST_LEVEL = 1;
export const LAST_LEVEL = 3;
/** How many of the latest graded answers decide the level. */
export const ADAPTIVE_WINDOW = 10;
/** Fewer answers than this are too little to move the level (one quiz of five is enough). */
export const ADAPTIVE_MIN_ANSWERS = 5;
/** This share of hits or more in the window raises the level by one. */
export const ADAPTIVE_RAISE_AT = 0.8;
/** This share of hits or less in the window lowers the level by one. */
export const ADAPTIVE_LOWER_AT = 0.4;

const clampLevel = (level: number): number =>
  Math.min(Math.max(Math.trunc(level), FIRST_LEVEL), LAST_LEVEL);

/**
 * The level of the next quiz (plan 1.14). `results` are the participant's graded answers, newest
 * first, true for a hit; only the latest `ADAPTIVE_WINDOW` count. With no history, or too little
 * of it, the level stays where it was (the first one for somebody new).
 */
export function nextAdaptiveLevel(input: {
  previousLevel: number | null;
  results: readonly boolean[];
}): number {
  const previous = clampLevel(input.previousLevel ?? FIRST_LEVEL);
  const window = input.results.slice(0, ADAPTIVE_WINDOW);
  if (window.length < ADAPTIVE_MIN_ANSWERS) return previous;
  const hitRate = window.filter(Boolean).length / window.length;
  if (hitRate >= ADAPTIVE_RAISE_AT) return clampLevel(previous + 1);
  if (hitRate <= ADAPTIVE_LOWER_AT) return clampLevel(previous - 1);
  return previous;
}

/** A graded attempt as the adaptive level reads it. */
export interface GradedAttemptHistory {
  level: number;
  questions: readonly StoredQuizQuestion[];
  answers: QuizAnswers;
}

/**
 * The level the participant earned: the last attempt's level moved by the latest answers.
 * `attempts` come newest first. An attempt left completely blank (the clock closed it) says
 * nothing about what the participant knows, so it is skipped; a blank answer inside an answered
 * attempt counts as a miss.
 */
export function levelFromHistory(
  attempts: readonly GradedAttemptHistory[],
): number {
  const answered = attempts.filter((attempt) =>
    attempt.answers.some((answer) => answer !== null),
  );
  const results: boolean[] = [];
  for (const attempt of answered) {
    attempt.questions.forEach((question, index) => {
      // A written answer is graded by points, not as a hit: it does not move the level.
      if (question.kind === "open") return;
      results.push(attempt.answers[index] === question.correctIndex);
    });
    if (results.length >= ADAPTIVE_WINDOW) break;
  }
  return nextAdaptiveLevel({
    previousLevel: answered[0]?.level ?? null,
    results,
  });
}
