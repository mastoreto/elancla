import type { OpenAnswerDto } from "@ancla/contracts";
import type { OpenAnswerRow } from "../../data";

/** Who wrote it, for the pastoral: the name they chose, else their email, else nobody. */
const participantLabel = (row: OpenAnswerRow): string | null =>
  row.attempt.participant.displayName ?? row.attempt.participant.email;

export function toOpenAnswerDto(
  row: OpenAnswerRow,
  day: number | null,
): OpenAnswerDto {
  return {
    id: row.id,
    attemptId: row.attemptId,
    devotionalId: row.question.devotionalId,
    day,
    participantLabel: participantLabel(row),
    prompt: row.question.prompt,
    reference: row.question.reference,
    text: row.text,
    verdict: row.verdict,
    points: row.points,
    feedback: row.feedback,
    model: row.model,
    reviewed: row.reviewedAt !== null,
    submittedAt: (row.attempt.submittedAt ?? row.createdAt).toISOString(),
  };
}
