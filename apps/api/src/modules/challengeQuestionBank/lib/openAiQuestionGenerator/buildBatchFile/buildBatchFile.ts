import type { QuestionRequest } from "../../../domain";
import { buildResponsesBody } from "../buildResponsesBody";

/** The endpoint every line of the batch targets. */
export const BATCH_ENDPOINT = "/v1/responses";

/**
 * The input file of a batch: JSONL, one request per line with its `custom_id`, `method`, `url`
 * and `body` (the Batch API format). A file can target only one model.
 */
export function buildBatchFile(
  model: string,
  requests: readonly QuestionRequest[],
): string {
  return `${requests
    .map((request) =>
      JSON.stringify({
        custom_id: request.customId,
        method: "POST",
        url: BATCH_ENDPOINT,
        body: buildResponsesBody(model, request),
      }),
    )
    .join("\n")}\n`;
}
