import { QuestionGenerationFailedError } from "../../../domain";

/** The parts of a Responses API object the parser reads (a live call and a batch output line share it). */
export interface ResponsesResult {
  status?: string | null;
  incomplete_details?: { reason?: string | null } | null;
  error?: { message?: string | null } | null;
  /** What the call cost in tokens; the Responses API always returns it. */
  usage?: {
    input_tokens?: number | null;
    output_tokens?: number | null;
  } | null;
  output?: ReadonlyArray<{
    type: string;
    content?: ReadonlyArray<{
      type: string;
      text?: string;
      refusal?: string;
    }> | null;
  }> | null;
}

const fail = (reason: string): never => {
  throw new QuestionGenerationFailedError(reason);
};

/**
 * The raw questions of a Responses API object: the JSON the model wrote under the structured
 * output schema. A refusal, a cut-off answer or a body that is not that JSON is an error with a
 * reason the pastoral can read.
 */
export function parseResponsesBody(body: ResponsesResult): unknown[] {
  if (body.error?.message) fail(body.error.message);
  if (body.status === "incomplete") {
    fail(
      `the answer was cut off (${body.incomplete_details?.reason ?? "unknown reason"})`,
    );
  }
  const parts = (body.output ?? [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? []);
  const refusal = parts.find((part) => part.type === "refusal");
  if (refusal)
    fail(`the model refused: ${refusal.refusal ?? "no reason given"}`);
  const text = parts
    .filter((part) => part.type === "output_text")
    .map((part) => part.text ?? "")
    .join("");
  if (text === "") return fail("the model answered nothing");
  try {
    const parsed: unknown = JSON.parse(text);
    const questions = (parsed as { questions?: unknown }).questions;
    if (Array.isArray(questions)) return questions;
  } catch {
    // Falls through to the error below.
  }
  return fail("the answer is not the expected JSON");
}
