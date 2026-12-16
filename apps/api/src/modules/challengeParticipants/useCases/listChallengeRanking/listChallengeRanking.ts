import {
  AUDIT_ACTIONS,
  type ChallengeRankingDto,
  type ChallengeRankingQuery,
  challengeWeeksIn,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { getChallengeRanking } from "../getChallengeRanking";

/**
 * The ranking for the CRM: everyone with a name or an email, with their email. Personal data, so
 * every read is audited like the participants list.
 */
export async function listChallengeRanking(
  ctx: AuthenticatedContext,
  query: ChallengeRankingQuery,
): Promise<ChallengeRankingDto> {
  const ranking = await getChallengeRanking({
    organizationId: ctx.organizationId,
    editionId: query.editionId,
    week: query.week,
  });
  const items = ranking.rows
    .filter((row) => row.displayName !== null || row.email !== null)
    .map(
      ({
        showNameInRanking: _shown,
        churchId: _church,
        lastSeenAt: _seen,
        dayPoints: _days,
        ...row
      }) => row,
    );
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.challengeParticipant.listed,
    entity: { type: "challengeEdition", id: query.editionId },
    metadata: { count: items.length, ranking: true, week: query.week ?? null },
  });
  return {
    week: query.week ?? null,
    weeks: challengeWeeksIn(Math.max(0, ...ranking.days)),
    items,
  };
}
