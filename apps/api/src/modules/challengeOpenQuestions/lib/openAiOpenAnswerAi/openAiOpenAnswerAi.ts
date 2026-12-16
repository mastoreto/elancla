import { zodTextFormat } from "openai/helpers/zod";
import { QuestionGenerationFailedError } from "../../../challengeQuestionBank";
import {
  buildOpenGradingPrompt,
  buildOpenProposalPrompt,
  OPEN_GRADE_OUTPUT_NAME,
  OPEN_PROPOSAL_OUTPUT_NAME,
  openGradeModelOutput,
  openProposalModelOutput,
  parseOpenGrade,
  parseOpenProposals,
} from "../../domain";
import type { OpenAnswerAi } from "../openAnswerAi";

/** A grade is a verdict and two sentences; proposals are a few short texts. Reasoning needs room. */
const GRADE_MAX_OUTPUT_TOKENS = 2000;
const PROPOSE_MAX_OUTPUT_TOKENS = 6000;
const REASONING_EFFORT = "low";

const toPlainFormat = (
  schema: Parameters<typeof zodTextFormat>[0],
  name: string,
) =>
  JSON.parse(JSON.stringify(zodTextFormat(schema, name))) as {
    type: "json_schema";
    name: string;
    strict: true;
    schema: Record<string, unknown>;
  };

const gradeFormat = toPlainFormat(openGradeModelOutput, OPEN_GRADE_OUTPUT_NAME);
const proposalFormat = toPlainFormat(
  openProposalModelOutput,
  OPEN_PROPOSAL_OUTPUT_NAME,
);

/** The parts of a Responses API object that are read. */
export interface OpenAiResponse {
  status?: string | null;
  error?: { message?: string | null } | null;
  output?: ReadonlyArray<{
    type: string;
    content?: ReadonlyArray<{
      type: string;
      text?: string;
      refusal?: string;
    }> | null;
  }> | null;
}

/** The one OpenAI call this adapter makes, in our own terms: tests inject a fake of it. */
export interface OpenAiResponsesPort {
  createResponse(body: {
    model: string;
    instructions: string;
    input: string;
    reasoning: { effort: typeof REASONING_EFFORT };
    max_output_tokens: number;
    text: { format: typeof gradeFormat };
  }): Promise<OpenAiResponse>;
}

/** The JSON the model wrote under the structured-output schema; throws when there is none. */
export function readOutputJson(response: OpenAiResponse): unknown {
  if (response.error?.message) {
    throw new QuestionGenerationFailedError(response.error.message);
  }
  if (response.status === "incomplete") {
    throw new QuestionGenerationFailedError("the answer was cut off");
  }
  const parts = (response.output ?? [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? []);
  if (parts.some((part) => part.type === "refusal")) {
    throw new QuestionGenerationFailedError("the model refused");
  }
  const text = parts
    .filter((part) => part.type === "output_text")
    .map((part) => part.text ?? "")
    .join("");
  try {
    return JSON.parse(text);
  } catch {
    throw new QuestionGenerationFailedError(
      "the answer is not the expected JSON",
    );
  }
}

/** The grader and proposer behind OpenAI: structured outputs on the Responses API, one call each. */
export function createOpenAiOpenAnswerAi(
  api: OpenAiResponsesPort,
  model: string,
): OpenAnswerAi {
  return {
    model,

    async grade(request) {
      const { instructions, input } = buildOpenGradingPrompt(request);
      const output = readOutputJson(
        await api.createResponse({
          model,
          instructions,
          input,
          reasoning: { effort: REASONING_EFFORT },
          max_output_tokens: GRADE_MAX_OUTPUT_TOKENS,
          text: { format: gradeFormat },
        }),
      );
      const grade = parseOpenGrade(output);
      if (!grade) {
        throw new QuestionGenerationFailedError("the grade is not valid");
      }
      return grade;
    },

    async propose(request) {
      const { instructions, input } = buildOpenProposalPrompt(request);
      const output = readOutputJson(
        await api.createResponse({
          model,
          instructions,
          input,
          reasoning: { effort: REASONING_EFFORT },
          max_output_tokens: PROPOSE_MAX_OUTPUT_TOKENS,
          text: { format: proposalFormat as unknown as typeof gradeFormat },
        }),
      );
      return parseOpenProposals(output);
    },
  };
}
