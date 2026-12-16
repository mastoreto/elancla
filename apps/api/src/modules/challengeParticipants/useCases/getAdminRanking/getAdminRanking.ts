import type { AdminRankingDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { findShownEditionRow } from "../../../challenges";
import { listChurchRows } from "../../data";
import { memberLabel } from "../../domain";
import { getChallengeRanking } from "../getChallengeRanking";
import { resolveAdminScope } from "../resolveAdminScope";

/**
 * The detailed ranking of the churches an administrator sees: points per day, how many quizzes
 * and leaves, and the last time each person came in. Names or masked emails: never a full email.
 */
export async function getAdminRanking(input: {
  organizationId: string;
  participantId: string;
  churchId?: string;
}): Promise<AdminRankingDto> {
  const scope = await resolveAdminScope({
    organizationId: input.organizationId,
    participantId: input.participantId,
    requestedChurchId: input.churchId,
  });
  const shown = await findShownEditionRow(db, input.organizationId);
  if (!shown) return { days: [], items: [] };
  const [ranking, churches] = await Promise.all([
    getChallengeRanking({
      organizationId: input.organizationId,
      editionId: shown.edition.id,
      churchIds: scope.churchIds,
    }),
    listChurchRows(db, input.organizationId, scope.churchIds),
  ]);
  const churchName = new Map(
    churches.map((church) => [church.id, church.name]),
  );
  return {
    days: [...ranking.days].sort((a, b) => a - b),
    items: ranking.rows
      .filter((row) => row.churchId !== null)
      .map((row) => ({
        position: row.position,
        participantId: row.participantId,
        name: memberLabel(row),
        churchName: row.churchId
          ? (churchName.get(row.churchId) ?? null)
          : null,
        points: row.points,
        readings: row.readings,
        quizzes: row.quizzes,
        correctAnswers: row.correctAnswers,
        leaves: row.leaves,
        penaltyPoints: row.penaltyPoints,
        dayPoints: row.dayPoints,
        lastSeenAt: (row.lastSeenAt ?? new Date(0)).toISOString(),
      })),
  };
}
