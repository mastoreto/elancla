import { z } from "zod";
import { challengeQuestionLevel } from "../challengeQuestionBank";

/*
 * What the pastoral reviews of a running edition (plan 1.14): how much two people of a level share
 * of their quiz, which questions people miss the most, and which attempts look irregular.
 */

/** Share of a quiz two people of a level may share on average before the CRM warns (30%). */
export const QUESTION_REPETITION_MAX_RATE = 0.3;
/** A question needs at least this many servings before its error rate says anything. */
export const HARD_QUESTIONS_MIN_SERVED = 10;
export const HARD_QUESTIONS_LIMIT = 10;
export const FLAGGED_ATTEMPTS_LIMIT = 50;

/** Why the server marked an attempt (see `flagQuizAttempt` in the API). */
export const QUIZ_FLAG_REASONS = [
  "too_fast",
  "near_full_time_no_leaves",
  "late",
] as const;
export type QuizFlagReason = (typeof QUIZ_FLAG_REASONS)[number];

export const questionRepetitionLevelDto = z.strictObject({
  level: challengeQuestionLevel,
  /** Attempts served at this level that day. */
  attempts: z.number().int().min(0),
  /** 0 to 1; `null` with fewer than two attempts, when there is nothing to compare. */
  rate: z.number().min(0).max(1).nullable(),
  /** The rate passes `QUESTION_REPETITION_MAX_RATE`: the level needs more approved questions. */
  aboveTarget: z.boolean(),
});
export type QuestionRepetitionLevelDto = z.infer<
  typeof questionRepetitionLevelDto
>;

export const questionRepetitionDayDto = z.strictObject({
  devotionalId: z.uuid(),
  /** Only the levels somebody was served at; days without attempts are absent. */
  levels: z.array(questionRepetitionLevelDto),
});

/** `GET /challenges/editions/{id}/questions/repetition`: the real repetition of each day. */
export const editionQuestionRepetitionDto = z.strictObject({
  editionId: z.uuid(),
  days: z.array(questionRepetitionDayDto),
});
export type EditionQuestionRepetitionDto = z.infer<
  typeof editionQuestionRepetitionDto
>;

export const hardQuestionDto = z.strictObject({
  questionId: z.uuid(),
  devotionalId: z.uuid(),
  day: z.number().int().nullable(),
  level: challengeQuestionLevel,
  prompt: z.string(),
  timesServed: z.number().int().min(1),
  timesCorrect: z.number().int().min(0),
  /** 0 to 1: the share of servings that were answered wrong. */
  errorRate: z.number().min(0).max(1),
});
export type HardQuestionDto = z.infer<typeof hardQuestionDto>;

/** `GET /challenges/editions/{id}/questions/hardest`: the most missed approved questions. */
export const hardQuestionsDto = z.strictObject({
  editionId: z.uuid(),
  /** The servings a question needed to be listed. */
  minServed: z.number().int(),
  items: z.array(hardQuestionDto),
});
export type HardQuestionsDto = z.infer<typeof hardQuestionsDto>;

export const flaggedAttemptDto = z.strictObject({
  attemptId: z.uuid(),
  participantId: z.uuid(),
  /** Anonymous participants have neither. */
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  devotionalId: z.uuid(),
  day: z.number().int().nullable(),
  level: challengeQuestionLevel,
  flagReason: z.enum(QUIZ_FLAG_REASONS),
  leaves: z.number().int().min(0),
  /** Multiples of 0.5: the quiz's points after the penalty. */
  points: z.number().min(0).multipleOf(0.5),
  submittedAt: z.iso.datetime({ offset: true }),
});
export type FlaggedAttemptDto = z.infer<typeof flaggedAttemptDto>;

export const flaggedAttemptsQuery = z.object({ editionId: z.uuid() });

/** `GET /challenges/quiz-attempts/flagged`: the newest attempts that look irregular. */
export const flaggedAttemptsDto = z.strictObject({
  items: z.array(flaggedAttemptDto),
});
export type FlaggedAttemptsDto = z.infer<typeof flaggedAttemptsDto>;
