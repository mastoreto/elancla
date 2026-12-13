import {
  CORRECT_ANSWER_POINTS_BY_LEVEL,
  QUIZ_LEAVE_PENALTY,
  QUIZ_POINTS,
} from '@ancla/contracts/challenges/challengeScore';
import {
  formatPoints,
  QUIZ_TIME_LIMIT_SECONDS,
} from '@ancla/contracts/challenges/quizFairPlay';

const SECONDS_PER_MINUTE = 60;

export interface QuizRules {
  /** Time to answer once started. */
  minutes: number;
  /** Points for answering at all. */
  answered: number;
  /** A correct answer at the first and at the last level. */
  min: number;
  max: number;
  /** What each exit from the quiz takes off, as the screens show it ("7,5"). */
  penalty: string;
}

/**
 * The quiz rules of plan 1.14 as the copy states them. The questions (and their levels) only come
 * from the server once a quiz starts, so pages tell the rules instead of a total.
 */
export function quizRules(locale: string): QuizRules {
  return {
    minutes: QUIZ_TIME_LIMIT_SECONDS / SECONDS_PER_MINUTE,
    answered: QUIZ_POINTS,
    min: Math.min(...CORRECT_ANSWER_POINTS_BY_LEVEL),
    max: Math.max(...CORRECT_ANSWER_POINTS_BY_LEVEL),
    penalty: formatPoints(QUIZ_LEAVE_PENALTY, locale),
  };
}
