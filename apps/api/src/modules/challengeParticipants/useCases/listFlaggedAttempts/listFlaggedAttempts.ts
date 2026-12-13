import {
  AUDIT_ACTIONS,
  FLAGGED_ATTEMPTS_LIMIT,
  type FlaggedAttemptDto,
  type FlaggedAttemptsDto,
  fromStoredPoints,
  QUIZ_FLAG_REASONS,
  type QuizFlagReason,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { findEditionRow } from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import { listFlaggedAttemptRows } from "../../data";

const isFlagReason = (value: string | null): value is QuizFlagReason =>
  (QUIZ_FLAG_REASONS as readonly (string | null)[]).includes(value);

/**
 * The attempts of an edition the server marked as irregular (too fast, almost the whole time with
 * no leaves, late), newest first, for the pastoral to review. They name people, so reading them is
 * audited like the participant list.
 */
export async function listFlaggedAttempts(
  ctx: AuthenticatedContext,
  editionId: string,
): Promise<FlaggedAttemptsDto> {
  if (!(await findEditionRow(db, ctx.organizationId, editionId))) {
    throw new NotFoundError("The edition was not found");
  }
  const [rows, live] = await Promise.all([
    listFlaggedAttemptRows(
      ctx.organizationId,
      editionId,
      FLAGGED_ATTEMPTS_LIMIT,
    ),
    listLiveSnapshots(ctx.organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const dayOf = new Map(
    live.map((row) => [
      row.entityId,
      (row.snapshot as { day?: number }).day ?? null,
    ]),
  );
  const items = rows.flatMap((row): FlaggedAttemptDto[] =>
    isFlagReason(row.flagReason) && row.submittedAt !== null
      ? [
          {
            attemptId: row.id,
            participantId: row.participantId,
            displayName: row.participant.displayName,
            email: row.participant.email,
            devotionalId: row.devotionalId,
            day: dayOf.get(row.devotionalId) ?? null,
            level: row.level as FlaggedAttemptDto["level"],
            flagReason: row.flagReason,
            leaves: row.leaves.length,
            points: fromStoredPoints(row.points),
            submittedAt: row.submittedAt.toISOString(),
          },
        ]
      : [],
  );
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.challengeParticipant.listed,
    entity: { type: "challengeEdition", id: editionId },
    metadata: { count: items.length, flaggedAttempts: true },
  });
  return { items };
}
