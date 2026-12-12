import type {
  ParticipantSessionDto,
  VerifyEmailCodeBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuditSource } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import {
  findLatestEmailCode,
  type ParticipantRow,
  recordFailedAttempt,
  spendEmailCodes,
} from "../../data";
import {
  EMAIL_CODE_MAX_ATTEMPTS,
  emailCodeMatches,
  InvalidEmailCodeError,
} from "../../domain";
import { settleVerifiedEmail } from "../settleVerifiedEmail";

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
  return withTransaction(db, (tx) =>
    settleVerifiedEmail(tx, {
      organizationId,
      participant: input.participant,
      token: input.token,
      email: body.email,
      displayName: accepted.displayName,
      source: input.source,
      now,
    }),
  );
}
