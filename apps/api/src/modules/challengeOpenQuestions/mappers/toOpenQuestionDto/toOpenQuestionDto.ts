import type { OpenQuestionDto } from "@ancla/contracts";
import type { OpenQuestionRow } from "../../data";

export function toOpenQuestionDto(row: OpenQuestionRow): OpenQuestionDto {
  return {
    id: row.id,
    devotionalId: row.devotionalId,
    locale: row.locale,
    prompt: row.prompt,
    reference: row.reference,
    source: row.source,
    status: row.status,
    model: row.model,
    timesServed: row.timesServed,
    createdAt: row.createdAt.toISOString(),
  };
}
