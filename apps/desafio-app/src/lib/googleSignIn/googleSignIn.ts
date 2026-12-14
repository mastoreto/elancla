import { googleWebClientId } from '../../config';
import { GoogleSignInError } from '../googleSignInError';

/**
 * The native Google account picker, behind one function. The library is imported on demand so a
 * build without the native module (or without a client ID) never loads it.
 * Resolves the ID token the API verifies, or `null` when the person closed the picker. A failure
 * of Google's own step throws `GoogleSignInError` with its status code.
 */
export async function requestGoogleIdToken(): Promise<string | null> {
  if (!googleWebClientId) return null;
  const google = await import('@react-native-google-signin/google-signin');
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } =
    google;
  try {
    GoogleSignin.configure({ webClientId: googleWebClientId });
    await GoogleSignin.hasPlayServices();
    // Always show the account picker instead of silently reusing the last account.
    await GoogleSignin.signOut().catch(() => undefined);
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    if (!response.data.idToken) throw new GoogleSignInError(null);
    return response.data.idToken;
  } catch (cause) {
    if (cause instanceof GoogleSignInError) throw cause;
    const code = isErrorWithCode(cause) ? String(cause.code) : null;
    if (code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw new GoogleSignInError(code);
  }
}
