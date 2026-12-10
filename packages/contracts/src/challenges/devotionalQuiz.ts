import { z } from "zod";
import {
  DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_MAX_OPTIONS,
  DEVOTIONAL_QUIZ_MAX_QUESTIONS,
  DEVOTIONAL_QUIZ_MIN_OPTIONS,
  DEVOTIONAL_QUIZ_MIN_QUESTIONS,
  DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH,
} from "./challengeConstants";

/**
 * One multiple-choice question of a devotional (D-62). It is graded on the device: there are no
 * prizes, so the correct answer travels with the question on purpose.
 */
export const devotionalQuizQuestion = z
  .strictObject({
    prompt: z.string().trim().min(1).max(DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH),
    options: z
      .array(z.string().trim().min(1).max(DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH))
      .min(DEVOTIONAL_QUIZ_MIN_OPTIONS)
      .max(DEVOTIONAL_QUIZ_MAX_OPTIONS),
    correctIndex: z.number().int().min(0),
    explanation: z
      .string()
      .trim()
      .max(DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH)
      .transform((value) => (value === "" ? undefined : value))
      .optional(),
  })
  .refine((question) => question.correctIndex < question.options.length, {
    path: ["correctIndex"],
    message: "The correct answer must be one of the options",
  });
export type DevotionalQuizQuestion = z.infer<typeof devotionalQuizQuestion>;

/** A devotional's quiz in one language: optional, 2 to 4 questions. */
export const devotionalQuiz = z
  .array(devotionalQuizQuestion)
  .min(DEVOTIONAL_QUIZ_MIN_QUESTIONS)
  .max(DEVOTIONAL_QUIZ_MAX_QUESTIONS);
export type DevotionalQuiz = z.infer<typeof devotionalQuiz>;
