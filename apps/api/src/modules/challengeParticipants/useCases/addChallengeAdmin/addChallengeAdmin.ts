import { type AddAdminBody, AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { NotFoundError, ValidationError } from "../../../../core/errors";
import { findParticipantForAdmin, saveAdmin } from "../../data";
import { resolveAdminScope } from "../resolveAdminScope";

/**
 * Makes an existing account of the challenge an administrator, by email. A Challenge Admin can add
 * another one (no church) or a church admin (with `churchId`); a church admin can only add admins of
 * their own church, and the person must already belong to it.
 */
export async function addChallengeAdmin(input: {
  organizationId: string;
  participantId: string;
  body: AddAdminBody;
  source: AuditSource;
}): Promise<void> {
  const scope = await resolveAdminScope(input);
  const churchId =
    scope.role === "church" ? scope.churchIds[0] : input.body.churchId;
  if (
    scope.role === "church" &&
    input.body.churchId &&
    input.body.churchId !== churchId
  ) {
    throw new ValidationError("That is not your church", [
      { path: "churchId", message: "Only your own church" },
    ]);
  }
  if (churchId) {
    await resolveAdminScope({ ...input, requestedChurchId: churchId });
  }
  const target = await findParticipantForAdmin(
    db,
    input.organizationId,
    input.body.email,
  );
  if (!target)
    throw new NotFoundError("No account of the challenge has that email");
  if (churchId && target.churchId !== churchId) {
    throw new ValidationError("That person is not in the church", [
      { path: "email", message: "They must join the church first" },
    ]);
  }
  await saveAdmin(db, {
    organizationId: input.organizationId,
    participantId: target.id,
    role: churchId ? "CHURCH" : "CHALLENGE",
    churchId: churchId ?? null,
  });
  await writeAudit(db, input.source, {
    action: AUDIT_ACTIONS.challengeChurch.adminAdded,
    entity: { type: "challengeParticipant", id: target.id },
    metadata: { churchId: churchId ?? null, by: input.participantId },
  });
}
