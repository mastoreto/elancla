import { challengeApi } from '../../api';
import { readGoogleReturn } from './readGoogleReturn';

/** Where the challenge site sends the browser back once Google is done. */
export const GOOGLE_RETURN_URL = 'desafio://cuenta';
const VERIFIER_BYTES = 32;

const toBase64Url = (base64: string): string =>
  base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/**
 * "Continue with Google" through the platform API: the app holds no Google SDK or client ID. It
 * asks the API where to send the browser, opens that page in a browser tab, and finishes with the
 * proof that comes back in the `desafio://` link. The secret behind `challenge` never leaves the
 * phone until the end, so another app that caught the link could not use it.
 * Resolves `false` when the person closed the tab or Google did not confirm.
 * ponytail: the secret lives in memory; if Android kills the app while the tab is open the
 * person just taps the button again.
 */
export async function signInWithGoogle(locale: string): Promise<boolean> {
  const Crypto = await import('expo-crypto');
  const WebBrowser = await import('expo-web-browser');
  const verifier = toBase64Url(
    btoa(String.fromCharCode(...Crypto.getRandomBytes(VERIFIER_BYTES)))
  );
  const challenge = toBase64Url(
    await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      verifier,
      { encoding: Crypto.CryptoEncoding.BASE64 }
    )
  );
  const url = await challengeApi.startGoogleSignIn(challenge, locale);
  const result = await WebBrowser.openAuthSessionAsync(url, GOOGLE_RETURN_URL);
  if (result.type !== 'success') return false;
  const back = readGoogleReturn(result.url);
  if (back.status !== 'ok') return false;
  await challengeApi.finishGoogleSignIn(back.handoff, verifier, locale);
  return true;
}
