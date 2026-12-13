import type { EditionQuestionRepetitionDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findEditionRow, listDevotionalRows } from "../../../challenges";
import { repetitionReport } from "../../domain";
import { getQuestionRepetition } from "../getQuestionRepetition";

/** The real repetition of every day of an edition, by level, for the "Preguntas" tabs. */
export async function getEditionRepetition(
  organizationId: string,
  editionId: string,
): Promise<EditionQuestionRepetitionDto> {
  if (!(await findEditionRow(db, organizationId, editionId))) {
    throw new NotFoundError("The edition was not found");
  }
  const rows = await listDevotionalRows(organizationId, editionId);
  const days = await getQuestionRepetition(
    organizationId,
    rows.map((row) => row.id),
  );
  return {
    editionId,
    days: days.map((day) => ({
      devotionalId: day.devotionalId,
      levels: repetitionReport(day.levels),
    })),
  };
}
