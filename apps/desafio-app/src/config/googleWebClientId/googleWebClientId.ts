/** The OAuth web client ID, or `null` when blank. Public by design (D-63): it is not a secret. */
export function resolveGoogleWebClientId(
  override: string | undefined
): string | null {
  const trimmed = override?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/** `null` turns "Continue with Google" off: the button is simply not shown. */
export const googleWebClientId = resolveGoogleWebClientId(
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
);
