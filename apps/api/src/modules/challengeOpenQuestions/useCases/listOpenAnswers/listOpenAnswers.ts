import { AUDIT_ACTIONS, type OpenAnswersDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { findEditionRow } from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import { listOpenAnswerRows } from "../../data";
import { toOpenAnswerDto } from "../../mappers";

/** The newest written answers kept for review: enough to read, not a full archive. */
export const OPEN_ANSWERS_LIMIT = 200;

/**
 * The written answers of an edition with how they were graded, newest first, for the pastoral to
 * review. They name people, so reading them is audited like the participant list.
 */
export async function listOpenAnswers(
  ctx: AuthenticatedContext,
  editionId: string,
  pendingOnly: boolean,
): Promise<OpenAnswersDto> {
  if (!(await findEditionRow(db, ctx.organizationId, editionId))) {
    throw new NotFoundError("The edition was not found");
  }
  const [rows, live] = await Promise.all([
    listOpenAnswerRows(ctx.organizationId, editionId, {
      pendingOnly,
      take: OPEN_ANSWERS_LIMIT,
    }),
    listLiveSnapshots(ctx.organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const dayOf = new Map(
    live.map((row) => [
      row.entityId,
      (row.snapshot as { day?: number }).day ?? null,
    ]),
  );
  const answers = rows.map((row) =>
    toOpenAnswerDto(row, dayOf.get(row.question.devotionalId) ?? null),
  );
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.challengeParticipant.listed,
    entity: { type: "challengeEdition", id: editionId },
    metadata: { count: answers.length, openAnswers: true },
  });
  return { editionId, answers };
}
