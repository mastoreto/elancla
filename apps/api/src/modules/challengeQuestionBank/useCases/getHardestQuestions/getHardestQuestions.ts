import {
  HARD_QUESTIONS_LIMIT,
  HARD_QUESTIONS_MIN_SERVED,
  type HardQuestionDto,
  type HardQuestionsDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findEditionRow, listDevotionalRows } from "../../../challenges";
import { listCurrentRevisionRows } from "../../../editorial";
import { listServedQuestionRows } from "../../data";
import { currentSnapshot, rankHardQuestions } from "../../domain";

/**
 * The approved questions people miss the most in an edition, so the pastoral can see whether a
 * level is well calibrated. Only questions served enough times are listed.
 */
export async function getHardestQuestions(
  organizationId: string,
  editionId: string,
): Promise<HardQuestionsDto> {
  if (!(await findEditionRow(db, organizationId, editionId))) {
    throw new NotFoundError("The edition was not found");
  }
  const [devotionals, revisions] = await Promise.all([
    listDevotionalRows(organizationId, editionId),
    listCurrentRevisionRows(organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const served = await listServedQuestionRows(
    organizationId,
    devotionals.map((row) => row.id),
    HARD_QUESTIONS_MIN_SERVED,
  );
  const items = rankHardQuestions(served, {
    minServed: HARD_QUESTIONS_MIN_SERVED,
    limit: HARD_QUESTIONS_LIMIT,
  }).map((question): HardQuestionDto => {
    const snapshot = currentSnapshot(revisions, question.devotionalId) as {
      day?: number;
    } | null;
    return {
      questionId: question.id,
      devotionalId: question.devotionalId,
      day: snapshot?.day ?? null,
      level: question.level as HardQuestionDto["level"],
      prompt: question.prompt,
      timesServed: question.timesServed,
      timesCorrect: question.timesCorrect,
      errorRate: question.errorRate,
    };
  });
  return { editionId, minServed: HARD_QUESTIONS_MIN_SERVED, items };
}
