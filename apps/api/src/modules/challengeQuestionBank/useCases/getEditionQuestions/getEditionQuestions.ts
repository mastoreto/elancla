import type {
  EditionDayQuestionsDto,
  EditionQuestionsDto,
  QuestionBatchDto,
} from "@ancla/contracts";
import { CHALLENGE_QUESTION_LEVELS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findEditionRow, listDevotionalRows } from "../../../challenges";
import { listCurrentRevisionRows } from "../../../editorial";
import { type BatchRow, countQuestions, listBatchRows } from "../../data";
import { currentSnapshot } from "../../domain";
import { toQuestionBatchDto } from "../../mappers";
import { findDefaultLocale } from "../findDefaultLocale";

/** What the CRM needs to follow the bank of an edition: each day's counts and its batches. */
export async function getEditionQuestions(
  organizationId: string,
  editionId: string,
): Promise<EditionQuestionsDto> {
  if (!(await findEditionRow(db, organizationId, editionId))) {
    throw new NotFoundError("The edition was not found");
  }
  const [rows, revisions, locale, batches] = await Promise.all([
    listDevotionalRows(organizationId, editionId),
    listCurrentRevisionRows(organizationId, "CHALLENGE_DEVOTIONAL"),
    findDefaultLocale(organizationId),
    listBatchRows(organizationId, editionId),
  ]);
  const counts = await countQuestions(
    organizationId,
    rows.map((row) => row.id),
    locale,
  );
  const days = rows.map((row): EditionDayQuestionsDto => {
    const snapshot = currentSnapshot(revisions, row.id) as {
      day?: number;
      translations?: Record<string, { title?: string }>;
    } | null;
    const perLevel = (status: "APPROVED" | "PENDING") =>
      CHALLENGE_QUESTION_LEVELS.map(
        (level) =>
          counts.find(
            (count) =>
              count.devotionalId === row.id &&
              count.level === level &&
              count.status === status,
          )?.count ?? 0,
      );
    return {
      devotionalId: row.id,
      day: snapshot?.day ?? null,
      title: snapshot?.translations?.[locale]?.title ?? null,
      approved: perLevel("APPROVED"),
      pending: perLevel("PENDING"),
    };
  });
  return {
    editionId,
    days: days.sort(
      (a, b) =>
        (a.day ?? Number.MAX_SAFE_INTEGER) - (b.day ?? Number.MAX_SAFE_INTEGER),
    ),
    batches: batches.map(
      (batch: BatchRow): QuestionBatchDto => toQuestionBatchDto(batch),
    ),
  };
}
