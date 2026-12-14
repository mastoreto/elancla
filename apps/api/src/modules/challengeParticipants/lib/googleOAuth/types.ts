import type { GoogleIdentity } from "../googleTokenVerifier";

/** The server side of "Continue with Google". Behind an interface so tests never reach Google. */
export interface GoogleOAuthClient {
  /** The Google page the browser opens; `state` comes back untouched to `redirectUri`. */
  authorizationUrl(input: { redirectUri: string; state: string }): string;
  /** Trades the one-time code for the identity. Throws `GoogleTokenInvalidError` when refused. */
  exchangeCode(input: {
    code: string;
    redirectUri: string;
  }): Promise<GoogleIdentity>;
}
