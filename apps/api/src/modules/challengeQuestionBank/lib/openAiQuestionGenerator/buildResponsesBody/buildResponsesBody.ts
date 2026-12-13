import { zodTextFormat } from "openai/helpers/zod";
import {
  buildQuestionPrompt,
  QUESTION_MODEL_OUTPUT_NAME,
  type QuestionRequest,
  questionModelOutput,
} from "../../../domain";

/** Room for 25 questions with their explanations plus the reasoning tokens. */
export const MAX_OUTPUT_TOKENS = 24_000;
/** A little reasoning helps the single-correct-answer rule without costing much. */
export const REASONING_EFFORT = "low";

/** The structured-output format, as plain JSON (the SDK helper adds nothing a batch file cannot hold). */
const textFormat = JSON.parse(
  JSON.stringify(
    zodTextFormat(questionModelOutput, QUESTION_MODEL_OUTPUT_NAME),
  ),
) as {
  type: "json_schema";
  name: string;
  strict: true;
  schema: Record<string, unknown>;
};

/** The body of a Responses API call (`POST /v1/responses`), the same for a live call and a batch line. */
export interface ResponsesBody {
  model: string;
  instructions: string;
  input: string;
  reasoning: { effort: typeof REASONING_EFFORT };
  max_output_tokens: number;
  text: { format: typeof textFormat };
}

export function buildResponsesBody(
  model: string,
  request: QuestionRequest,
): ResponsesBody {
  const { instructions, input } = buildQuestionPrompt(request);
  return {
    model,
    instructions,
    input,
    reasoning: { effort: REASONING_EFFORT },
    max_output_tokens: MAX_OUTPUT_TOKENS,
    text: { format: textFormat },
  };
}
