import {
  type GoogleFinishBody,
  PARTICIPANT_DISPLAY_NAME_MAX_LENGTH,
  type ParticipantSessionDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuditSource } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { getApiEnv } from "../../../../core/env";
import type { ParticipantRow } from "../../data";
import { GoogleTokenInvalidError } from "../../domain";
import { matchesGoogleChallenge, readGoogleHandoff } from "../../lib";
import { settleVerifiedEmail } from "../settleVerifiedEmail";

interface FinishGoogleInput {
  organizationId: string;
  participant: ParticipantRow;
  token: string;
  body: GoogleFinishBody;
  source: AuditSource;
  now: Date;
}

/**
 * Ends "Continue with Google": the handoff proves the email, so it settles exactly like a verified
 * email code (link, reuse or merge, D-62). Only the participant that started the sign-in can use
 * it, and the app must also show the secret behind its challenge.
 */
export async function finishGoogleSignIn(
  input: FinishGoogleInput,
): Promise<ParticipantSessionDto> {
  const handoff = await readGoogleHandoff(
    input.body.handoff,
    getApiEnv().BETTER_AUTH_SECRET,
    input.now,
  );
  if (
    handoff.organizationId !== input.organizationId ||
    handoff.participantId !== input.participant.id ||
    !matchesGoogleChallenge(input.body.verifier, handoff.challenge)
  )
    throw new GoogleTokenInvalidError();
  return withTransaction(db, (tx) =>
    settleVerifiedEmail(tx, {
      organizationId: input.organizationId,
      participant: input.participant,
      token: input.token,
      email: handoff.email,
      displayName:
        handoff.name?.slice(0, PARTICIPANT_DISPLAY_NAME_MAX_LENGTH) ?? null,
      source: input.source,
      now: input.now,
    }),
  );
}
