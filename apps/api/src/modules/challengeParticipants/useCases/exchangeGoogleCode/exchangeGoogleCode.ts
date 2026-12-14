import type { GoogleExchangeBody, GoogleExchangeDto } from "@ancla/contracts";
import { getApiEnv } from "../../../../core/env";
import { GoogleTokenInvalidError } from "../../domain";
import {
  getGoogleOAuthClient,
  readGoogleState,
  signGoogleHandoff,
} from "../../lib";
import { googleRedirectUri } from "../googleRedirectUri";

/**
 * What the site's callback got from Google. A valid `state` always answers where to return; the
 * `handoff` is there only when Google confirmed the email (not when the person cancelled or the
 * code was refused). A `state` that is not ours is a 401.
 */
export async function exchangeGoogleCode(input: {
  organizationId: string;
  body: GoogleExchangeBody;
  now: Date;
}): Promise<GoogleExchangeDto> {
  const { organizationId, body, now } = input;
  const secret = getApiEnv().BETTER_AUTH_SECRET;
  const state = await readGoogleState(body.state, secret, now);
  if (state.organizationId !== organizationId)
    throw new GoogleTokenInvalidError();
  if (!body.code) return { target: state.target, handoff: null };
  const redirectUri = await googleRedirectUri(organizationId);
  const identity = await getGoogleOAuthClient()
    .exchangeCode({ code: body.code, redirectUri })
    .catch((error: unknown) => {
      if (error instanceof GoogleTokenInvalidError) return null;
      throw error;
    });
  if (!identity) return { target: state.target, handoff: null };
  const handoff = await signGoogleHandoff(
    { ...state, email: identity.email, name: identity.name },
    secret,
    now,
  );
  return { target: state.target, handoff };
}
