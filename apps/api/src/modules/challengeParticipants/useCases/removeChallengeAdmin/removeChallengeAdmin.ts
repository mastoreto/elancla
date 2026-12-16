import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { ForbiddenError, NotFoundError } from "../../../../core/errors";
import { deleteAdmin, findAdminOf } from "../../data";
import { resolveAdminScope } from "../resolveAdminScope";

/**
 * Removes an administrator inside the caller's scope. Nobody removes themself (it could leave a
 * church without an administrator); a church admin cannot touch Challenge Admins.
 */
export async function removeChallengeAdmin(input: {
  organizationId: string;
  participantId: string;
  targetId: string;
  source: AuditSource;
}): Promise<void> {
  const scope = await resolveAdminScope(input);
  if (input.targetId === input.participantId) {
    throw new ForbiddenError("You cannot remove yourself");
  }
  const target = await findAdminOf(db, input.targetId);
  const inScope =
    target &&
    target.organizationId === input.organizationId &&
    (scope.role === "challenge" ||
      (target.role === "CHURCH" &&
        target.churchId !== null &&
        scope.churchIds.includes(target.churchId)));
  if (!inScope) throw new NotFoundError("That administrator was not found");
  await deleteAdmin(db, input.targetId);
  await writeAudit(db, input.source, {
    action: AUDIT_ACTIONS.challengeChurch.adminRemoved,
    entity: { type: "challengeParticipant", id: input.targetId },
    metadata: { by: input.participantId },
  });
}
