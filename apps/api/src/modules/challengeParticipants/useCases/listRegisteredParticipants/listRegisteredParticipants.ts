import {
  AUDIT_ACTIONS,
  type ChallengeParticipantListDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { listDevotionalRows } from "../../../challenges";
import { listRegisteredParticipantRows } from "../../data";

/**
 * The registered participants, for support (D-62). Personal data: every read is audited.
 * ponytail: no paging; a church has hundreds at most.
 */
export async function listRegisteredParticipants(
  ctx: AuthenticatedContext,
  query: { editionId: string; search?: string },
): Promise<ChallengeParticipantListDto> {
  const devotionals = await listDevotionalRows(
    ctx.organizationId,
    query.editionId,
  );
  const devotionalIds = devotionals.map((row) => row.id);
  const rows = await listRegisteredParticipantRows({
    organizationId: ctx.organizationId,
    devotionalIds,
    search: query.search,
  });
  // Not best effort: personal data is not shown unless the read is on the trail.
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.challengeParticipant.listed,
    entity: { type: "challengeEdition", id: query.editionId },
    metadata: { count: rows.length, search: query.search ?? null },
  });
  return {
    items: rows.map((row) => ({
      id: row.id,
      displayName: row.displayName,
      email: row.email ?? "",
      registeredAt: (row.emailVerifiedAt ?? row.lastSeenAt).toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
      daysRead: row.progress.length,
      completed:
        devotionalIds.length > 0 &&
        row.progress.length === devotionalIds.length,
    })),
  };
}
