/** What the confirm / unsubscribe page shows. */
export type TokenPageState = 'pending' | 'ok' | 'invalid' | 'error';

interface TokenPageQuery {
  token: string | null;
  estado: string | null;
}

/**
 * The page is its own state machine through the query: `?token=` asks for the button, `?estado=`
 * is the answer of the endpoint. A visit with neither (a pasted half link) is an invalid link, and
 * an `error` without the token has nothing to retry with, so it is invalid too.
 */
export function resolveTokenPageState({
  token,
  estado,
}: TokenPageQuery): TokenPageState {
  if (estado === 'ok') return 'ok';
  if (estado === 'invalido') return 'invalid';
  if (!token) return 'invalid';
  return estado === 'error' ? 'error' : 'pending';
}
