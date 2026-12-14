import type { GoogleStartBody, GoogleStartDto } from "@ancla/contracts";
import { getApiEnv } from "../../../../core/env";
import type { ParticipantRow } from "../../data";
import { getGoogleOAuthClient, signGoogleState } from "../../lib";
import { googleRedirectUri } from "../googleRedirectUri";

/**
 * Begins "Continue with Google" on the server: the Google page to open, with a signed `state`
 * that remembers who asked and where to return. Nothing is stored.
 */
export async function startGoogleSignIn(input: {
  organizationId: string;
  participant: ParticipantRow;
  body: GoogleStartBody;
  now: Date;
}): Promise<GoogleStartDto> {
  const { organizationId, participant, body, now } = input;
  const google = getGoogleOAuthClient();
  const redirectUri = await googleRedirectUri(organizationId);
  const state = await signGoogleState(
    {
      organizationId,
      participantId: participant.id,
      target: body.target,
      challenge: body.challenge ?? null,
    },
    getApiEnv().BETTER_AUTH_SECRET,
    now,
  );
  return { url: google.authorizationUrl({ redirectUri, state }) };
}
