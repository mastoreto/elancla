import { z } from "zod";
import { fairPlayNoticeDto } from "./challengeChurchDto";
import {
  DEVOTIONAL_QUIZ_MAX_OPTIONS,
  QUIZ_ATTEMPT_MAX_QUESTIONS,
} from "./challengeConstants";
import {
  OPEN_ANSWER_MAX_LENGTH,
  OPEN_FEEDBACK_MAX_LENGTH,
  OPEN_VERDICTS,
} from "./challengeOpenQuestions";

/*
 * The quiz of a day graded by the server (plan 1.14). The questions a participant is served carry
 * no `correctIndex`: it only comes back, with the explanations, once the quiz is submitted.
 * Points are in real points (multiples of 0.5), not in the doubled storage format.
 */

const points = z.number().min(0).multipleOf(0.5);

export const quizAttemptParams = z.object({ attemptId: z.uuid() });

/** A question as served while the quiz is open. */
export const quizServedQuestionDto = z.strictObject({
  /** `open` is answered with written text (plan 1.16) and has no options. */
  kind: z.enum(["choice", "open"]),
  prompt: z.string(),
  options: z.array(z.string()),
  /** The question's difficulty (1 to 3). */
  level: z.number().int().min(1),
  /** What a correct answer to it is worth: 5, 7 or 10 by level. */
  points: z.number().min(0),
});
export type QuizServedQuestionDto = z.infer<typeof quizServedQuestionDto>;

/** How a written answer was graded: the verdict, the points and the short pastoral feedback. */
export const quizOpenResultDto = z.strictObject({
  /** What the participant wrote; empty when left blank. */
  text: z.string().max(OPEN_ANSWER_MAX_LENGTH),
  /** `null`: not graded yet, the pastoral reviews it and the points arrive later. */
  verdict: z.enum(OPEN_VERDICTS).nullable(),
  /** What the answer earned (0, 10 or 20). */
  pointsEarned: z.number().int().min(0),
  feedback: z.string().max(OPEN_FEEDBACK_MAX_LENGTH).optional(),
});
export type QuizOpenResultDto = z.infer<typeof quizOpenResultDto>;

export const quizResultQuestionDto = quizServedQuestionDto.extend({
  /** -1 for an open question: it has no option to point at. */
  correctIndex: z.number().int().min(-1),
  explanation: z.string().optional(),
  /** The option picked; `null` when left blank (always `null` for an open question). */
  answer: z.number().int().min(0).nullable(),
  /** Only for an open question. */
  open: quizOpenResultDto.optional(),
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
  z.strictObject({
    status: z.literal("not_started"),
    /** The notice of the participant's church (plan 1.15); absent = the default one. */
    fairPlay: fairPlayNoticeDto.optional(),
  }),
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

/**
 * `POST quiz/{day}/start`: a client that can show an open question says so. Without it the server
 * never serves one, so an older app is never given a question it cannot answer.
 */
export const startQuizBody = z.strictObject({
  openQuestions: z.boolean().optional(),
});
export type StartQuizBody = z.infer<typeof startQuizBody>;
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
  /**
   * What was written for the open questions, aligned with the questions (null where the question
   * is multiple choice or was left blank). Absent when the quiz has none.
   */
  openAnswers: z
    .array(z.string().max(OPEN_ANSWER_MAX_LENGTH).nullable())
    .max(QUIZ_ATTEMPT_MAX_QUESTIONS)
    .optional(),
});
export type SubmitQuizBody = z.infer<typeof submitQuizBody>;
