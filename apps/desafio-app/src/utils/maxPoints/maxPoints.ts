import {
  CORRECT_ANSWER_POINTS,
  QUIZ_POINTS,
  READING_POINTS,
} from '@ancla/contracts/challenges/challengeScore';

/** The most a day can give: the reading (articles) plus the quiz and every right answer. */
export function maxPoints(kind: 'article' | 'quiz', questions: number): number {
  const reading = kind === 'article' ? READING_POINTS : 0;
  const quiz =
    questions > 0 ? QUIZ_POINTS + questions * CORRECT_ANSWER_POINTS : 0;
  return reading + quiz;
}
