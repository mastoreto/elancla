import { googleWebClientId } from '../../config';

/**
 * The native Google account picker, behind one function. The library is imported on demand so a
 * build without the native module (or without a client ID) never loads it.
 * Resolves the ID token the API verifies, or `null` when the person closed the picker.
 */
export async function requestGoogleIdToken(): Promise<string | null> {
  if (!googleWebClientId) return null;
  const { GoogleSignin, isSuccessResponse } = await import(
    '@react-native-google-signin/google-signin'
  );
  GoogleSignin.configure({ webClientId: googleWebClientId });
  await GoogleSignin.hasPlayServices();
  // Always show the account picker instead of silently reusing the last account.
  await GoogleSignin.signOut().catch(() => undefined);
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null;
  return response.data.idToken ?? null;
}
