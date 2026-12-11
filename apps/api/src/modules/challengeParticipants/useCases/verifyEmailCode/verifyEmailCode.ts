import {
  AUDIT_ACTIONS,
  type ParticipantSessionDto,
  type VerifyEmailCodeBody,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import {
  addParticipantToken,
  findLatestEmailCode,
  findParticipantByEmail,
  mergeParticipantInto,
  type ParticipantRow,
  recordFailedAttempt,
  spendEmailCodes,
  updateParticipantRow,
} from "../../data";
import {
  EMAIL_CODE_MAX_ATTEMPTS,
  emailCodeMatches,
  InvalidEmailCodeError,
  issueParticipantToken,
} from "../../domain";
import { toParticipantMe } from "../toParticipantMe";

interface VerifyInput {
  organizationId: string;
  /** The participant of the device that asks, and the token it already has. */
  participant: ParticipantRow;
  token: string;
  body: VerifyEmailCodeBody;
  source: AuditSource;
  now: Date;
}

/**
 * Checks the code. A new email is attached to the calling participant (it keeps its token); a
 * known one signs this device in as its owner, bringing the anonymous progress along (D-62).
 */
export async function verifyEmailCode(
  input: VerifyInput,
): Promise<ParticipantSessionDto> {
  const { organizationId, body, now } = input;
  const accepted = await withTransaction(db, async (tx) => {
    const pending = await findLatestEmailCode(
      tx,
      organizationId,
      body.email,
      now,
    );
    if (!pending || pending.attempts >= EMAIL_CODE_MAX_ATTEMPTS) return null;
    if (!emailCodeMatches(body.email, body.code, pending.codeHash)) {
      await recordFailedAttempt(tx, pending.id);
      return null;
    }
    await spendEmailCodes(tx, organizationId, body.email, now);
    return { displayName: pending.displayName };
  });
  // Thrown after the commit, so the failed attempt is counted.
  if (!accepted) throw new InvalidEmailCodeError();
  return withTransaction(db, (tx) => settle(tx, input, accepted.displayName));
}

async function settle(
  tx: Prisma.TransactionClient,
  input: VerifyInput,
  typedName: string | null,
): Promise<ParticipantSessionDto> {
  const { organizationId, participant, body, now } = input;
  const owner = await findParticipantByEmail(tx, organizationId, body.email);
  if (!owner || owner.id === participant.id) {
    const row = await updateParticipantRow(tx, participant.id, {
      email: body.email,
      emailVerifiedAt: owner?.emailVerifiedAt ?? now,
      displayName: participant.displayName ?? typedName,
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
