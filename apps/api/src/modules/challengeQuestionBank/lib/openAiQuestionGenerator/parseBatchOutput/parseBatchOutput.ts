import type {
  BatchAnswer,
  BatchRequestRef,
  TokenUsage,
} from "../../questionGenerator";
import {
  parseResponsesBody,
  type ResponsesResult,
} from "../parseResponsesBody";

/** One line of a batch output or error file (Batch API). */
interface BatchOutputLine {
  custom_id?: string;
  response?: { status_code?: number; body?: ResponsesResult } | null;
  error?: { message?: string; code?: string } | null;
}

const NO_ANSWER = "the provider returned no answer for this request";

function readLines(file: string): BatchOutputLine[] {
  const lines: BatchOutputLine[] = [];
  for (const line of file.split("\n")) {
    if (line.trim() === "") continue;
    try {
      lines.push(JSON.parse(line) as BatchOutputLine);
    } catch {
      // A damaged line cannot be matched to a request; the request ends up "without answer".
    }
  }
  return lines;
}

function usageOf(body: ResponsesResult): TokenUsage | null {
  const input = body.usage?.input_tokens;
  const output = body.usage?.output_tokens;
  if (typeof input !== "number" || typeof output !== "number") return null;
  return { inputTokens: input, outputTokens: output };
}

function answerOf(line: BatchOutputLine): BatchAnswer | null {
  if (!line.custom_id) return null;
  const customId = line.custom_id;
  const message = line.error?.message;
  if (message) return { customId, questions: null, error: message };
  const status = line.response?.status_code;
  if (!line.response?.body || (status !== undefined && status >= 400)) {
    return {
      customId,
      questions: null,
      error: `the provider answered status ${status ?? "unknown"}`,
    };
  }
  try {
    const usage = usageOf(line.response.body);
    return {
      customId,
      questions: parseResponsesBody(line.response.body),
      error: null,
      ...(usage ? { usage } : {}),
    };
  } catch (error) {
    return {
      customId,
      questions: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * The answers of a finished batch. Output order is not input order, so each line is matched by
 * `custom_id`; the error file has the same line shape. Requests that appear in neither file come
 * back as failed, so none is lost silently.
 */
export function parseBatchOutput(
  outputFile: string,
  errorFile: string,
  requests: readonly BatchRequestRef[],
): BatchAnswer[] {
  const byId = new Map<string, BatchAnswer>();
  for (const line of [...readLines(errorFile), ...readLines(outputFile)]) {
    const answer = answerOf(line);
    if (answer && !byId.has(answer.customId)) byId.set(answer.customId, answer);
  }
  return requests.map(
    ({ customId }) =>
      byId.get(customId) ?? { customId, questions: null, error: NO_ANSWER },
  );
}
