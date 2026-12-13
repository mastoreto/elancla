import { listServedQuizzes, type ServedQuizRow } from "../../data";
import { type RepetitionRate, repetitionByLevel } from "../../domain";

export interface DayRepetition {
  devotionalId: string;
  levels: RepetitionRate[];
}

/**
 * The real repetition of each day by level, measured on the quizzes people were actually served
 * (the CRM shows it so the pastoral generates more questions where it passes 30%). Days without
 * attempts are absent.
 */
export async function getQuestionRepetition(
  organizationId: string,
  devotionalIds: readonly string[],
): Promise<DayRepetition[]> {
  const rows = await listServedQuizzes(organizationId, devotionalIds);
  const byDay = new Map<string, ServedQuizRow[]>();
  for (const row of rows) {
    byDay.set(row.devotionalId, [...(byDay.get(row.devotionalId) ?? []), row]);
  }
  return [...byDay.entries()].map(([devotionalId, quizzes]) => ({
    devotionalId,
    levels: repetitionByLevel(quizzes),
  }));
}
