/** Cookie that remembers the visitor already watched (or skipped) the story. */
const COOKIE = 'ancla_navidad_historia=vista';
/** Past Christmas, so it covers the whole season. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 60;

export function hasSeenStory(): boolean {
  return document.cookie.split('; ').includes(COOKIE);
}

export function rememberStorySeen(): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Firefox and older Safari.
  document.cookie = `${COOKIE}; max-age=${MAX_AGE_SECONDS}; path=/; SameSite=Lax`;
}
