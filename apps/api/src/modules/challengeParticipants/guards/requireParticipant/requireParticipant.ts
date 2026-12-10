import {
  PARTICIPANT_TOKEN_HEADER,
  PARTICIPANT_TOKEN_MAX_LENGTH,
} from "@ancla/contracts";
import type { Context, MiddlewareHandler } from "hono";
import type { AppEnv } from "../../../../core/context";
import { UnauthenticatedError } from "../../../../core/errors";
import {
  findParticipantByTokenHash,
  type ParticipantRow,
  touchParticipant,
} from "../../data";
import { hashParticipantToken } from "../../domain";

interface ParticipantAccess {
  participant: ParticipantRow;
  token: string;
}

// Keyed by the request, so the handler reads what the guard resolved without another query.
const resolved = new WeakMap<Request, ParticipantAccess>();

/**
 * 401 unless `X-Participant-Token` is a device token of a participant of the church the site key
 * belongs to (D-62). Runs after `requireChallengeSiteKey`, which sets the church. A CRM session
 * is never a participant, and a participant token never opens a CRM route.
 */
export const requireParticipant: MiddlewareHandler<AppEnv> = async (
  c,
  next,
) => {
  const token = c.req.header(PARTICIPANT_TOKEN_HEADER) ?? "";
  const organizationId = c.get("ctx").organizationId;
  if (
    !organizationId ||
    !token ||
    token.length > PARTICIPANT_TOKEN_MAX_LENGTH
  ) {
    throw new UnauthenticatedError();
  }
  const participant = await findParticipantByTokenHash(
    organizationId,
    hashParticipantToken(token),
  );
  if (!participant) throw new UnauthenticatedError();
  resolved.set(c.req.raw, { participant, token });
  await touchParticipant(participant.id, new Date());
  await next();
};

export function participantOf(c: Context<AppEnv>): ParticipantAccess {
  const access = resolved.get(c.req.raw);
  if (!access) throw new UnauthenticatedError();
  return access;
}
