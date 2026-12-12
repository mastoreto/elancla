import { AUDIT_ACTIONS, type ParticipantSessionDto } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import {
  addParticipantToken,
  findParticipantByEmail,
  mergeParticipantInto,
  type ParticipantRow,
  updateParticipantRow,
} from "../../data";
import { issueParticipantToken } from "../../domain";
import { toParticipantMe } from "../toParticipantMe";

interface SettleInput {
  organizationId: string;
  /** The participant of the device that asks, and the token it already has. */
  participant: ParticipantRow;
  token: string;
  /** An email already proven (by a code or by Google). */
  email: string;
  /** Used only when the participant has no name yet. */
  displayName: string | null;
  source: AuditSource;
  now: Date;
}

/**
 * Attaches a proven email. A new email goes to the calling participant (it keeps its token); a
 * known one signs this device in as its owner, bringing the anonymous progress along (D-62).
 */
export async function settleVerifiedEmail(
  tx: Prisma.TransactionClient,
  input: SettleInput,
): Promise<ParticipantSessionDto> {
  const { organizationId, participant, email, now } = input;
  const owner = await findParticipantByEmail(tx, organizationId, email);
  if (!owner || owner.id === participant.id) {
    const row = await updateParticipantRow(tx, participant.id, {
      email,
      emailVerifiedAt: owner?.emailVerifiedAt ?? now,
      displayName: participant.displayName ?? input.displayName,
    });
    await writeAudit(tx, input.source, {
      action: AUDIT_ACTIONS.challengeParticipant.emailVerified,
      entity: { type: "challengeParticipant", id: row.id },
    });
    return { token: input.token, participant: toParticipantMe(row) };
  }
  await mergeParticipantInto(tx, participant.id, owner.id);
  const { token, hash } = issueParticipantToken();
  await addParticipantToken(tx, owner.id, hash);
  await writeAudit(tx, input.source, {
    action: AUDIT_ACTIONS.challengeParticipant.signedIn,
    entity: { type: "challengeParticipant", id: owner.id },
  });
  return { token, participant: toParticipantMe(owner) };
}
