import type { QuestionBatchDto } from "@ancla/contracts";
import type { BatchRow } from "../../data";

export function toQuestionBatchDto(batch: BatchRow): QuestionBatchDto {
  const count = (status: BatchRow["requests"][number]["status"]) =>
    batch.requests.filter((request) => request.status === status).length;
  return {
    id: batch.id,
    model: batch.model,
    status: batch.status,
    requests: batch.requests.length,
    collected: count("COLLECTED"),
    failed: count("FAILED"),
    error: batch.error,
    createdAt: batch.createdAt.toISOString(),
  };
}
