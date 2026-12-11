import {
  PARTICIPANT_TOKEN_HEADER,
  PARTICIPANT_TOKEN_MAX_LENGTH,
} from "@ancla/contracts";
import type { Context } from "hono";
import type { AppEnv } from "../../../../core/context";
import { findParticipantByTokenHash, type ParticipantRow } from "../../data";
import { hashParticipantToken } from "../../domain";

/**
 * The participant of the request's device token, or `null` when there is none or it is not valid:
 * for routes that answer everyone and add something for a known participant. Runs after
 * `requireChallengeSiteKey`, which sets the church.
 */
export async function findOptionalParticipant(
  c: Context<AppEnv>,
): Promise<ParticipantRow | null> {
  const token = c.req.header(PARTICIPANT_TOKEN_HEADER) ?? "";
  const organizationId = c.get("ctx").organizationId;
  if (
    !organizationId ||
    !token ||
    token.length > PARTICIPANT_TOKEN_MAX_LENGTH
  ) {
    return null;
  }
  return findParticipantByTokenHash(
    organizationId,
    hashParticipantToken(token),
  );
}
