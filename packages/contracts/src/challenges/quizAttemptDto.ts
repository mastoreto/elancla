import { z } from "zod";
import {
  DEVOTIONAL_QUIZ_MAX_OPTIONS,
  QUIZ_ATTEMPT_MAX_QUESTIONS,
} from "./challengeConstants";

/*
 * The quiz of a day graded by the server (plan 1.14). The questions a participant is served carry
 * no `correctIndex`: it only comes back, with the explanations, once the quiz is submitted.
 * Points are in real points (multiples of 0.5), not in the doubled storage format.
 */

const points = z.number().min(0).multipleOf(0.5);

export const quizAttemptParams = z.object({ attemptId: z.uuid() });

/** A question as served while the quiz is open. */
export const quizServedQuestionDto = z.strictObject({
  prompt: z.string(),
  options: z.array(z.string()),
  /** The question's difficulty (1 to 3). */
  level: z.number().int().min(1),
  /** What a correct answer to it is worth: 5, 7 or 10 by level. */
  points: z.number().min(0),
});
export type QuizServedQuestionDto = z.infer<typeof quizServedQuestionDto>;

export const quizResultQuestionDto = quizServedQuestionDto.extend({
  correctIndex: z.number().int().min(0),
  explanation: z.string().optional(),
  /** The option picked; `null` when left blank. */
  answer: z.number().int().min(0).nullable(),
});
export type QuizResultQuestionDto = z.infer<typeof quizResultQuestionDto>;

export const quizResultDto = z.strictObject({
  correctCount: z.number().int().min(0),
  total: z.number().int().min(1),
  level: z.number().int().min(1),
  /** Times the participant left the quiz. */
  leaves: z.number().int().min(0),
  /** What the leaves took off (leaves x 7.5). */
  penaltyPoints: points,
  /** The quiz's points after the penalty (never below 0). */
  points,
  /** The day was completed late after the grace save was spent: `points` is already halved. */
  halved: z.boolean().optional(),
  questions: z.array(quizResultQuestionDto),
});
export type QuizResultDto = z.infer<typeof quizResultDto>;

/** The quiz of a day for one participant: not started, open (answering) or submitted. */
export const quizAttemptDto = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("not_started") }),
  z.strictObject({
    status: z.literal("open"),
    attemptId: z.uuid(),
    startedAt: z.iso.datetime({ offset: true }),
    expiresAt: z.iso.datetime({ offset: true }),
    /** Seconds left according to the server's clock. */
    remainingSeconds: z.number().int().min(0),
    timeLimitSeconds: z.number().int().min(1),
    /** The difficulty level assigned to the participant for this attempt (1 to 3). */
    level: z.number().int().min(1),
    leaves: z.number().int().min(0),
    penaltyPoints: points,
    questions: z.array(quizServedQuestionDto),
  }),
  z.strictObject({
    status: z.literal("submitted"),
    result: quizResultDto,
  }),
]);
export type QuizAttemptDto = z.infer<typeof quizAttemptDto>;

/** `POST quiz/{attemptId}/leave`: nothing to send, the server timestamps the leave. */
export const leaveQuizBody = z.strictObject({});
export const quizLeaveDto = z.strictObject({
  leaves: z.number().int().min(0),
  penaltyPoints: points,
});
export type QuizLeaveDto = z.infer<typeof quizLeaveDto>;

/** `POST quiz/{attemptId}/submit`: the option picked for each question, in order (null = blank). */
export const submitQuizBody = z.strictObject({
  answers: z
    .array(
      z
        .number()
        .int()
        .min(0)
        .max(DEVOTIONAL_QUIZ_MAX_OPTIONS - 1)
        .nullable(),
    )
    .min(1)
    .max(QUIZ_ATTEMPT_MAX_QUESTIONS),
});
export type SubmitQuizBody = z.infer<typeof submitQuizBody>;
