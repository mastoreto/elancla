import { type AdminPenaltiesDto, QUIZ_LEAVE_PENALTY } from "@ancla/contracts";
import { db } from "@ancla/db";
import { findShownEditionRow } from "../../../challenges";
import { listLiveSnapshots } from "../../../editorial";
import { listPenaltyAttemptRows } from "../../data";
import { memberLabel } from "../../domain";
import { resolveAdminScope } from "../resolveAdminScope";

const PENALTIES_LIMIT = 200;

/**
 * Quizzes of the edition with leaves or a flag, inside the administrator's churches, newest first:
 * who, which day and why. A forgiven one stays on the list (so it can be seen) but costs nothing.
 */
export async function listAdminPenalties(input: {
  organizationId: string;
  participantId: string;
  churchId?: string;
}): Promise<AdminPenaltiesDto> {
  const scope = await resolveAdminScope({
    organizationId: input.organizationId,
    participantId: input.participantId,
    requestedChurchId: input.churchId,
  });
  const shown = await findShownEditionRow(db, input.organizationId);
  if (!shown) return { items: [] };
  const [rows, live] = await Promise.all([
    listPenaltyAttemptRows({
      organizationId: input.organizationId,
      editionId: shown.edition.id,
      churchIds: scope.churchIds,
      take: PENALTIES_LIMIT,
    }),
    listLiveSnapshots(input.organizationId, "CHALLENGE_DEVOTIONAL"),
  ]);
  const dayOf = new Map(
    live.map((row) => [
      row.entityId,
      (row.snapshot as { day?: number }).day ?? null,
    ]),
  );
  return {
    items: rows.flatMap((row) =>
      row.submittedAt
        ? [
            {
              attemptId: row.id,
              participantId: row.participantId,
              name: memberLabel(row.participant),
              churchName: row.participant.church?.name ?? null,
              day: dayOf.get(row.devotionalId) ?? null,
              leaves: row.leaves.length,
              penaltyPoints: row.forgivenAt
                ? 0
                : row.leaves.length * QUIZ_LEAVE_PENALTY,
              flagReason: row.flagReason,
              forgiven: row.forgivenAt !== null,
              submittedAt: row.submittedAt.toISOString(),
            },
          ]
        : [],
    ),
  };
}
