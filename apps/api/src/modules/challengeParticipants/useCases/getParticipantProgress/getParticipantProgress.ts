import type { ParticipantProgressDto } from "@ancla/contracts";
import { listProgressRows } from "../../data";
import { loadEditionDays } from "../loadEditionDays";

const isAnswerList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => Number.isInteger(item));

/** The days read in the active edition; other editions' readings are not listed. */
export async function getParticipantProgress(input: {
  organizationId: string;
  participantId: string;
  now: Date;
}): Promise<ParticipantProgressDto> {
  const [{ edition, days }, rows] = await Promise.all([
    loadEditionDays(input.organizationId, input.now),
    listProgressRows(input.participantId),
  ]);
  const dayOf = new Map(days.map((day) => [day.devotionalId, day.day]));
  const entries = rows.flatMap((row) => {
    const day = dayOf.get(row.devotionalId);
    if (day === undefined) return [];
    return [
      {
        day,
        readAt: row.readAt.toISOString(),
        quizAnswers: isAnswerList(row.quizAnswers) ? row.quizAnswers : null,
      },
    ];
  });
  return {
    year: edition?.year ?? null,
    entries: entries.sort((a, b) => a.day - b.day),
  };
}
