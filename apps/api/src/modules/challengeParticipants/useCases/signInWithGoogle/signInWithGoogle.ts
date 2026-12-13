import {
  type GoogleSignInBody,
  PARTICIPANT_DISPLAY_NAME_MAX_LENGTH,
  type ParticipantSessionDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuditSource } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import type { ParticipantRow } from "../../data";
import { getGoogleTokenVerifier } from "../../lib";
import { settleVerifiedEmail } from "../settleVerifiedEmail";

interface GoogleSignInInput {
  organizationId: string;
  participant: ParticipantRow;
  token: string;
  body: GoogleSignInBody;
  source: AuditSource;
  now: Date;
}

/**
 * "Continue with Google": the ID token proves the email, so it settles exactly like a verified
 * email code (link, reuse or merge, D-62). The name only fills a participant that has none.
 */
export async function signInWithGoogle(
  input: GoogleSignInInput,
): Promise<ParticipantSessionDto> {
  // Resolved before the transaction: no database connection is held while Google is queried.
  const identity = await getGoogleTokenVerifier().verify(input.body.idToken);
  const displayName = (identity.name ?? input.body.name ?? null)?.slice(
    0,
    PARTICIPANT_DISPLAY_NAME_MAX_LENGTH,
  );
  return withTransaction(db, (tx) =>
    settleVerifiedEmail(tx, {
      organizationId: input.organizationId,
      participant: input.participant,
      token: input.token,
      email: identity.email,
      displayName: displayName ?? null,
      source: input.source,
      now: input.now,
    }),
  );
}
