import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from "jose";
import { GoogleTokenInvalidError } from "../../domain";
import type { GoogleTokenVerifier } from "./types";

const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = ["accounts.google.com", "https://accounts.google.com"];

/** Verifies the signature against Google's published keys (cached by jose), `iss`, `aud` and `exp`. */
export function createJoseGoogleVerifier(
  clientIds: string[],
  // Injected by the test with a local key set; production uses Google's.
  keys: JWTVerifyGetKey = createRemoteJWKSet(new URL(GOOGLE_JWKS_URL)),
): GoogleTokenVerifier {
  return {
    async verify(idToken) {
      try {
        const { payload } = await jwtVerify(idToken, keys, {
          issuer: GOOGLE_ISSUERS,
          audience: clientIds,
        });
        const { email, email_verified: emailVerified, name } = payload;
        if (emailVerified !== true || typeof email !== "string" || !email) {
          throw new GoogleTokenInvalidError();
        }
        return {
          email: email.trim().toLowerCase(),
          name: typeof name === "string" && name.trim() ? name.trim() : null,
        };
      } catch (error) {
        if (error instanceof GoogleTokenInvalidError) throw error;
        throw new GoogleTokenInvalidError();
      }
    },
  };
}
