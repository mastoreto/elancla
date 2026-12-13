import { db } from "@ancla/db";
import { passageRange } from "../../../bible";
import {
  type BatchRequestRow,
  type BatchRow,
  createQuestionRows,
  listQuestionRows,
  settleRequest,
} from "../../data";
import { screenGeneratedQuestions } from "../../domain";
import type { BatchAnswer } from "../../lib";
import { loadQuestionDay } from "../loadQuestionDay";

const NO_CONTEXT = "the day no longer has a devotional text or passage";

/**
 * Stores what one answer of a finished batch brought as PENDING questions and settles its request.
 * An answer with an error, or for a day that changed meanwhile, fails only its own request.
 * Returns how many questions were kept.
 */
export async function storeQuestionAnswer(
  batch: BatchRow,
  request: BatchRequestRow,
  answer: BatchAnswer,
): Promise<number> {
  if (answer.questions === null) {
    await settleRequest(db, request.id, {
      status: "FAILED",
      error: answer.error ?? "no questions",
    });
    return 0;
  }
  const day = await loadQuestionDay(
    batch.organizationId,
    request.devotionalId,
  ).catch(() => null);
  if (!day?.context) {
    await settleRequest(db, request.id, {
      status: "FAILED",
      error: NO_CONTEXT,
    });
    return 0;
  }
  const existing = await listQuestionRows(
    batch.organizationId,
    request.devotionalId,
    request.locale,
  );
  const { accepted } = screenGeneratedQuestions({
    raw: answer.questions,
    range: passageRange(day.context.passage),
    existingPrompts: existing.map((row) => row.prompt),
    limit: request.count,
  });
  await db.$transaction(async (tx) => {
    await createQuestionRows(
      tx,
      batch.organizationId,
      accepted.map((question) => ({
        ...question,
        devotionalId: request.devotionalId,
        locale: request.locale,
        level: request.level as 1 | 2 | 3,
        model: batch.model,
        batchId: batch.id,
      })),
    );
    await settleRequest(tx, request.id, { status: "COLLECTED" });
  });
  return accepted.length;
}
