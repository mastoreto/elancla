/** What the challenge site sent back through the `desafio://` link after Google. */
export type GoogleReturn =
  | { status: 'ok'; handoff: string }
  | { status: 'cancelled' };

/** Reads `desafio://cuenta?google=<handoff>`; anything else (an error, no proof) is a cancel. */
export function readGoogleReturn(url: string): GoogleReturn {
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const handoff = new URLSearchParams(query).get('google');
  return handoff ? { status: 'ok', handoff } : { status: 'cancelled' };
}
