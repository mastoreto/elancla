import { AUDIT_ACTIONS, type CrmAddChallengeAdminBody } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { findParticipantForAdmin, saveAdmin } from "../../data";

/** The first Challenge Admin is added here: an existing account of the challenge, by email. */
export async function addCrmChallengeAdmin(
  ctx: AuthenticatedContext,
  body: CrmAddChallengeAdminBody,
): Promise<void> {
  const target = await findParticipantForAdmin(
    db,
    ctx.organizationId,
    body.email,
  );
  if (!target)
    throw new NotFoundError("No account of the challenge has that email");
  await saveAdmin(db, {
    organizationId: ctx.organizationId,
    participantId: target.id,
    role: "CHALLENGE",
    churchId: null,
  });
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.challengeChurch.adminAdded,
    entity: { type: "challengeParticipant", id: target.id },
    metadata: { churchId: null, from: "crm" },
  });
}
