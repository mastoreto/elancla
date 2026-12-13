import type { QuestionRequest } from "../../domain";

/** A request already sent in a batch, enough to match its answer and to report it missing. */
export interface BatchRequestRef {
  customId: string;
  count: number;
}

export type BatchState =
  /** Still running at the provider. */
  | { status: "in_progress" }
  /** Finished; its answers can be collected (some requests may have failed). */
  | { status: "completed" }
  /** It will never produce answers (rejected, expired empty or cancelled). */
  | { status: "failed"; reason: string };

/** The answer to one request: the raw questions to screen, or why there are none. */
export interface BatchAnswer {
  customId: string;
  questions: unknown[] | null;
  error: string | null;
  /** Tokens this request used, when the provider reports them: the cost is measured from these. */
  usage?: TokenUsage;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

/**
 * Where the questions come from. The bank talks only to this interface: OpenAI behind it in
 * production, a deterministic fake in tests, CI and e2e. The questions come back raw (`unknown`)
 * because they are validated by the bank, never trusted.
 */
export interface QuestionGenerator {
  /** The model that writes the questions, stored with each one. */
  readonly model: string;
  /** Writes the questions of one level of one day now, within the request. */
  generateLevel(request: QuestionRequest): Promise<unknown[]>;
  /** Sends many requests as one batch (half price, up to 24 hours) and returns its provider id. */
  submitBatch(requests: readonly QuestionRequest[]): Promise<string>;
  pollBatch(providerBatchId: string): Promise<BatchState>;
  /** The answers of a completed batch; a request without an answer comes back with an error. */
  collectBatch(
    providerBatchId: string,
    requests: readonly BatchRequestRef[],
  ): Promise<BatchAnswer[]>;
}
