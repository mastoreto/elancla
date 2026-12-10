import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuditSource } from "../../../../core/audit";
import { writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { deleteParticipantRow } from "../../data";

/**
 * Erases a participant with their devices, progress and reminders (Ley 18.331): asked by the
 * person themself or by the CRM. The trail keeps only that it happened, never the email.
 */
export async function deleteParticipant(input: {
  organizationId: string;
  participantId: string;
  source: AuditSource;
}): Promise<void> {
  await withTransaction(db, async (tx) => {
    const deleted = await deleteParticipantRow(
      tx,
      input.organizationId,
      input.participantId,
    );
    if (!deleted) throw new NotFoundError("The participant was not found");
    await writeAudit(tx, input.source, {
      action: AUDIT_ACTIONS.challengeParticipant.deleted,
      entity: { type: "challengeParticipant", id: input.participantId },
    });
  });
}
