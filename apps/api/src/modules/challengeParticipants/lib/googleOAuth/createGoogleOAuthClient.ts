import { GoogleTokenInvalidError } from "../../domain";
import {
  createJoseGoogleVerifier,
  type GoogleTokenVerifier,
} from "../googleTokenVerifier";
import type { GoogleOAuthClient } from "./types";

const AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const TOKEN_TIMEOUT_MS = 8000;

interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  /** Injectable for tests. */
  fetch?: typeof globalThis.fetch;
  verifier?: GoogleTokenVerifier;
}

/**
 * The authorization-code flow with the platform's own Google client: the secret stays on the
 * server, and the ID token of the answer is verified like any other (signature, `iss`, `aud`).
 */
export function createGoogleOAuthClient(
  config: GoogleOAuthConfig,
): GoogleOAuthClient {
  const { clientId, clientSecret } = config;
  const doFetch = config.fetch ?? globalThis.fetch;
  const verifier = config.verifier ?? createJoseGoogleVerifier([clientId]);
  return {
    authorizationUrl({ redirectUri, state }) {
      const url = new URL(AUTHORIZATION_URL);
      url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid email profile",
        state,
        // Always the account picker, never a silent reuse of the last account.
        prompt: "select_account",
      }).toString();
      return url.toString();
    },
    async exchangeCode({ code, redirectUri }) {
      const response = await doFetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
        signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
      }).catch(() => null);
      if (!response?.ok) throw new GoogleTokenInvalidError();
      const data = (await response.json().catch(() => null)) as {
        id_token?: unknown;
      } | null;
      if (typeof data?.id_token !== "string")
        throw new GoogleTokenInvalidError();
      return verifier.verify(data.id_token);
    },
  };
}
