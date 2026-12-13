import {
  CORRECT_ANSWER_POINTS_BY_LEVEL,
  QUIZ_POINTS,
  QUIZ_QUESTIONS_PER_ATTEMPT,
  READING_POINTS,
} from '@ancla/contracts';

const TOP_HIT_POINTS = Math.max(...CORRECT_ANSWER_POINTS_BY_LEVEL);

/**
 * The most a day can give: the reading (articles) plus, with a quiz, answering it and every hit at
 * the hardest level. The server picks the questions and their level (plan 1.14), so this is a ceiling.
 */
export function maxPoints(kind: 'article' | 'quiz', hasQuiz: boolean): number {
  const reading = kind === 'article' ? READING_POINTS : 0;
  const quiz = hasQuiz
    ? QUIZ_POINTS + QUIZ_QUESTIONS_PER_ATTEMPT * TOP_HIT_POINTS
    : 0;
  return reading + quiz;
}
