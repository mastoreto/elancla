/** What a valid Google ID token proves about the person. */
export interface GoogleIdentity {
  /** Lower-cased, and always verified by Google. */
  email: string;
  name: string | null;
}

/** Checks a Google ID token. Behind an interface so tests never reach Google. */
export interface GoogleTokenVerifier {
  /** Throws `GoogleTokenInvalidError` when the token cannot be trusted. */
  verify(idToken: string): Promise<GoogleIdentity>;
}
