import { getApiEnv } from "../../../../core/env";
import { GoogleUnavailableError } from "../../domain";
import { createGoogleOAuthClient } from "./createGoogleOAuthClient";
import type { GoogleOAuthClient } from "./types";

let current: GoogleOAuthClient | undefined;
let forTests = false;

/**
 * The platform's Google client (the same `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` the CRM signs
 * in with); throws `GoogleUnavailableError` without them.
 */
export function getGoogleOAuthClient(): GoogleOAuthClient {
  if (current && forTests) return current;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = getApiEnv();
  if (GOOGLE_CLIENT_ID === "" || GOOGLE_CLIENT_SECRET === "")
    throw new GoogleUnavailableError();
  current ??= createGoogleOAuthClient({
    clientId: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
  });
  return current;
}

/** Tests swap in a fake; production code never calls this. */
export function setGoogleOAuthClientForTests(
  client: GoogleOAuthClient | undefined,
): void {
  current = client;
  forTests = client !== undefined;
}
