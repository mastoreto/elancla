import {
  QuestionGenerationFailedError,
  type QuestionRequest,
} from "../../domain";
import type {
  BatchAnswer,
  BatchRequestRef,
  BatchState,
  QuestionGenerator,
} from "../questionGenerator";
import { buildBatchFile } from "./buildBatchFile";
import { buildResponsesBody } from "./buildResponsesBody";
import { describeProviderError } from "./describeProviderError";
import type { OpenAiApi } from "./openAiBatchApi";
import { parseBatchOutput } from "./parseBatchOutput";
import { parseResponsesBody } from "./parseResponsesBody";

const EMPTY_FILE = "";

/** Runs a provider call and turns whatever it throws into an error the pastoral can read. */
async function guarded<Result>(call: () => Promise<Result>): Promise<Result> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof QuestionGenerationFailedError) throw error;
    throw new QuestionGenerationFailedError(describeProviderError(error));
  }
}

/**
 * The generator behind OpenAI: structured outputs on the Responses API for one level now, and the
 * Batch API (`/v1/responses`, 24h, half price) for a whole edition.
 */
export function createOpenAiQuestionGenerator(
  api: OpenAiApi,
  model: string,
): QuestionGenerator {
  return {
    model,

    generateLevel: (request) =>
      guarded(async () =>
        parseResponsesBody(
          await api.createResponse(buildResponsesBody(model, request)),
        ),
      ),

    submitBatch: (requests: readonly QuestionRequest[]) =>
      guarded(async () => {
        const fileId = await api.uploadBatchInput(
          buildBatchFile(model, requests),
        );
        return api.createBatch(fileId);
      }),

    pollBatch: (providerBatchId): Promise<BatchState> =>
      guarded(async () => {
        const batch = await api.retrieveBatch(providerBatchId);
        switch (batch.status) {
          case "completed":
            return { status: "completed" };
          case "expired":
          case "cancelled":
            // Whatever finished before the end is still in the output file.
            return batch.outputFileId
              ? { status: "completed" }
              : {
                  status: "failed",
                  reason: `the batch ${batch.status} without answers`,
                };
          case "failed":
            return {
              status: "failed",
              reason: batch.failure ?? "the provider rejected the batch file",
            };
          default:
            return { status: "in_progress" };
        }
      }),

    collectBatch: (
      providerBatchId,
      requests: readonly BatchRequestRef[],
    ): Promise<BatchAnswer[]> =>
      guarded(async () => {
        const batch = await api.retrieveBatch(providerBatchId);
        const [output, errors] = await Promise.all([
          batch.outputFileId ? api.readFile(batch.outputFileId) : EMPTY_FILE,
          batch.errorFileId ? api.readFile(batch.errorFileId) : EMPTY_FILE,
        ]);
        return parseBatchOutput(output, errors, requests);
      }),
  };
}
