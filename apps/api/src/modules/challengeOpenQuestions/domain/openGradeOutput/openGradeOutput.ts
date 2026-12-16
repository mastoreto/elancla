import {
  OPEN_FEEDBACK_MAX_LENGTH,
  OPEN_QUESTION_PROMPT_MAX_LENGTH,
  OPEN_QUESTION_REFERENCE_MAX_LENGTH,
  OPEN_VERDICTS,
  type OpenVerdict,
} from "@ancla/contracts";
import { z } from "zod";

/** What the model must answer when it grades: a verdict and a short feedback. Strict mode needs every field. */
export const openGradeModelOutput = z.object({
  verdict: z.enum(OPEN_VERDICTS),
  feedback: z.string(),
});
export const OPEN_GRADE_OUTPUT_NAME = "challenge_open_grade";

/** What the model must answer when it proposes questions: the question and its reference answer. */
export const openProposalModelOutput = z.object({
  questions: z.array(z.object({ prompt: z.string(), reference: z.string() })),
});
export const OPEN_PROPOSAL_OUTPUT_NAME = "challenge_open_questions";

export interface OpenGrade {
  verdict: OpenVerdict;
  feedback: string;
}

const clip = (text: string, max: number): string =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

/** The model's grade, validated: anything else is `null` and the answer goes to the pastoral. */
export function parseOpenGrade(raw: unknown): OpenGrade | null {
  const parsed = openGradeModelOutput.safeParse(raw);
  if (!parsed.success) return null;
  return {
    verdict: parsed.data.verdict,
    feedback: clip(parsed.data.feedback.trim(), OPEN_FEEDBACK_MAX_LENGTH),
  };
}

export interface OpenQuestionProposal {
  prompt: string;
  reference: string;
}

/** The proposals that fit the limits; the others are dropped one by one, not the whole answer. */
export function parseOpenProposals(raw: unknown): OpenQuestionProposal[] {
  const parsed = openProposalModelOutput.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.questions
    .map((question) => ({
      prompt: question.prompt.trim(),
      reference: question.reference.trim(),
    }))
    .filter(
      (question) =>
        question.prompt !== "" &&
        question.reference !== "" &&
        question.prompt.length <= OPEN_QUESTION_PROMPT_MAX_LENGTH &&
        question.reference.length <= OPEN_QUESTION_REFERENCE_MAX_LENGTH,
    );
}
