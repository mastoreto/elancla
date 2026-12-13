import { QUESTION_BANK_OPTIONS_MAX } from "@ancla/contracts";
import { z } from "zod";

/**
 * What the model must answer, as a JSON schema for structured outputs. It is lenient on purpose
 * (no length limits): a question that breaks a limit is dropped on its own by
 * `screenGeneratedQuestions` instead of failing the whole answer. Strict mode needs every field.
 */
export const questionModelOutput = z.object({
  questions: z.array(
    z.object({
      prompt: z.string(),
      options: z.array(z.string()),
      correctIndex: z
        .number()
        .int()
        .min(0)
        .max(QUESTION_BANK_OPTIONS_MAX - 1),
      explanation: z.string(),
    }),
  ),
});
export type QuestionModelOutput = z.infer<typeof questionModelOutput>;

/** Name of the schema the provider shows the model. */
export const QUESTION_MODEL_OUTPUT_NAME = "challenge_questions";
