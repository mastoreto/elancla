import { getApiEnv } from "../../../../core/env";
import { GoogleUnavailableError } from "../../domain";
import { createJoseGoogleVerifier } from "./createJoseGoogleVerifier";
import type { GoogleTokenVerifier } from "./types";

let current: GoogleTokenVerifier | undefined;
let cachedFor = "";

/** The verifier for the configured OAuth client IDs; throws `GoogleUnavailableError` without them. */
export function getGoogleTokenVerifier(): GoogleTokenVerifier {
  if (current && !cachedFor) return current;
  const raw = getApiEnv().GOOGLE_OAUTH_CLIENT_IDS;
  const clientIds = raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  if (clientIds.length === 0) throw new GoogleUnavailableError();
  if (!current || cachedFor !== raw) {
    current = createJoseGoogleVerifier(clientIds);
    cachedFor = raw;
  }
  return current;
}

/** Tests swap in a fake; production code never calls this. */
export function setGoogleTokenVerifierForTests(
  verifier: GoogleTokenVerifier | undefined,
): void {
  current = verifier;
  cachedFor = "";
}
