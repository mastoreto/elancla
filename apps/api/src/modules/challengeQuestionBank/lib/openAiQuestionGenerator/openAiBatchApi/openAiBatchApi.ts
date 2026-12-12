import type OpenAI from "openai";
import { toFile } from "openai";
import { BATCH_ENDPOINT } from "../buildBatchFile";
import type { ResponsesBody } from "../buildResponsesBody";
import type { ResponsesResult } from "../parseResponsesBody";

const BATCH_FILE_NAME = "question-requests.jsonl";
const BATCH_FILE_TYPE = "application/jsonl";

/** What the batch looks like to the generator, whatever the SDK calls it. */
export interface ProviderBatch {
  status:
    | "validating"
    | "failed"
    | "in_progress"
    | "finalizing"
    | "completed"
    | "expired"
    | "cancelling"
    | "cancelled";
  outputFileId: string | null;
  errorFileId: string | null;
  /** The provider's reason when the batch failed validation. */
  failure: string | null;
}

/**
 * The few OpenAI calls the generator makes, in our own terms. The real SDK sits behind
 * `createOpenAiBatchApi`; tests inject a fake of this port and never reach the network.
 */
export interface OpenAiApi {
  createResponse(body: ResponsesBody): Promise<ResponsesResult>;
  /** Uploads the JSONL input of a batch (`purpose: "batch"`) and returns the file id. */
  uploadBatchInput(jsonl: string): Promise<string>;
  /** Creates the batch on `/v1/responses` with the 24h window and returns its id. */
  createBatch(inputFileId: string): Promise<string>;
  retrieveBatch(batchId: string): Promise<ProviderBatch>;
  readFile(fileId: string): Promise<string>;
}

type OpenAiSdk = Pick<OpenAI, "responses" | "files" | "batches">;

/** Adapts the official SDK client (`openai`) to the port. */
export function createOpenAiBatchApi(sdk: OpenAiSdk): OpenAiApi {
  return {
    createResponse: (body) => sdk.responses.create(body),
    async uploadBatchInput(jsonl) {
      const file = await toFile(Buffer.from(jsonl, "utf8"), BATCH_FILE_NAME, {
        type: BATCH_FILE_TYPE,
      });
      return (await sdk.files.create({ file, purpose: "batch" })).id;
    },
    async createBatch(inputFileId) {
      const batch = await sdk.batches.create({
        input_file_id: inputFileId,
        endpoint: BATCH_ENDPOINT,
        completion_window: "24h",
      });
      return batch.id;
    },
    async retrieveBatch(batchId) {
      const batch = await sdk.batches.retrieve(batchId);
      return {
        status: batch.status,
        outputFileId: batch.output_file_id ?? null,
        errorFileId: batch.error_file_id ?? null,
        failure: batch.errors?.data?.[0]?.message ?? null,
      };
    },
    async readFile(fileId) {
      return (await sdk.files.content(fileId)).text();
    },
  };
}
