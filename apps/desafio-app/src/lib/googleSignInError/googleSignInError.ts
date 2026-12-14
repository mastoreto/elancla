/** Why the phone could not get a Google ID token (the server never saw the request). */
export type GoogleSignInFailure =
  | 'config'
  | 'playServices'
  | 'network'
  | 'unknown';

// Google Play services status codes (CommonStatusCodes), as the native module reports them.
const DEVELOPER_ERROR = '10';
const NETWORK_ERROR = '7';
const INTERNAL_ERROR = '8';
const PLAY_SERVICES_CODES = new Set([
  'PLAY_SERVICES_NOT_AVAILABLE',
  '1',
  '2',
  '3',
]);

/**
 * `config` is Google refusing this build: its signing certificate or package is not registered as
 * an Android OAuth client in the web client's project. Trying again never fixes it.
 */
export function googleSignInFailure(code: string | null): GoogleSignInFailure {
  if (code === DEVELOPER_ERROR) return 'config';
  if (code === NETWORK_ERROR || code === INTERNAL_ERROR) return 'network';
  if (code !== null && PLAY_SERVICES_CODES.has(code)) return 'playServices';
  return 'unknown';
}

/** Thrown by the sign-in when Google's own step fails; `code` goes on screen for support. */
export class GoogleSignInError extends Error {
  readonly failure: GoogleSignInFailure;

  constructor(readonly code: string | null) {
    super(`Google sign-in failed (${code ?? 'no code'})`);
    this.name = 'GoogleSignInError';
    this.failure = googleSignInFailure(code);
  }
}
