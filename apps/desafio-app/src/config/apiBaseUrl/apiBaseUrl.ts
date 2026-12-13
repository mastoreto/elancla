/** The only server the app talks to (D-63): the BFF of the challenge site. */
export const DEFAULT_API_BASE_URL = 'https://desafio.elancla.uy';

/** The base URL without trailing slashes; the default when the override is empty. */
export function resolveApiBaseUrl(override: string | undefined): string {
  const trimmed = override?.trim().replace(/\/+$/, '') ?? '';
  return trimmed === '' ? DEFAULT_API_BASE_URL : trimmed;
}

// A development override (the PC's address and the site's port); nothing secret goes in the app.
export const apiBaseUrl = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_DESAFIO_URL
);
