import { findChallengeSiteUrl } from "../../../public";
import { GoogleUnavailableError } from "../../domain";

/** Where Google sends the browser back: the challenge site's BFF, which hands the code to the API. */
export const GOOGLE_CALLBACK_PATH = "/api/challenge/google/callback";

/**
 * The redirect URI registered in the Google client, built from the site address set in the CRM.
 * Without a site there is nowhere to return: Google sign-in is off.
 */
export async function googleRedirectUri(
  organizationId: string,
): Promise<string> {
  const siteUrl = await findChallengeSiteUrl(organizationId);
  if (!siteUrl) throw new GoogleUnavailableError();
  return `${siteUrl.replace(/\/+$/, "")}${GOOGLE_CALLBACK_PATH}`;
}
