import type { AstroCookies } from 'astro';
import type { ParticipantRoute } from 'src/utils/participantRoute';

/*
 * The BFF of the challenge (D-63): the browser only talks to this site, which adds the CHALLENGE
 * site key and the visitor's address, and keeps the participant's device token in an HttpOnly
 * cookie so page scripts never see it.
 */

export const PARTICIPANT_COOKIE = 'desafio_participant';
// Browsers cap cookies at 400 days; the token is refreshed on every write anyway.
const COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
const UPSTREAM_TIMEOUT_MS = 5000;
const MAX_BODY_BYTES = 8 * 1024;
// The same header name goes to the API (the token) and comes back to the app (a token it must keep).
const PARTICIPANT_TOKEN_HEADER = 'x-participant-token';
const CLIENT_HEADER = 'x-desafio-client';
const APP_CLIENT = 'android';
const CLIENT_IP_HEADER = 'x-challenge-client-ip';
const GOOGLE_TOKEN_INVALID_CODE = 'google_token_invalid';

interface UpstreamConfig {
  baseUrl: string;
  apiKey: string;
}

export interface ProxyInput {
  request: Request;
  route: ParticipantRoute;
  cookies: AstroCookies;
  clientAddress: string;
  locale: string;
}

/** `{API_URL}/api/public/v1/{slug}/challenge` and the key, or `null` when the site has no key. */
export function readUpstreamConfig(
  env: Readonly<Record<string, string | undefined>>
): UpstreamConfig | null {
  const { API_URL, CHALLENGE_SITE_API_KEY, SITE_CHURCH_SLUG } = env;
  if (!API_URL || !CHALLENGE_SITE_API_KEY || !SITE_CHURCH_SLUG) return null;
  const base = API_URL.replace(/\/$/, '');
  return {
    baseUrl: `${base}/api/public/v1/${encodeURIComponent(SITE_CHURCH_SLUG)}/challenge`,
    apiKey: CHALLENGE_SITE_API_KEY,
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * The Android app (D-65) has no cookie jar to trust: it keeps the token itself and sends it in a
 * header. Only the app is handed its token back; the web keeps its HttpOnly cookie.
 */
export function isAppRequest(request: Request): boolean {
  return request.headers.get(CLIENT_HEADER) === APP_CLIENT;
}

/** The participant token of the request: the cookie first, then the app's header. */
export function readParticipantToken(
  request: Request,
  cookies: AstroCookies
): string | undefined {
  const fromCookie = cookies.get(PARTICIPANT_COOKIE)?.value;
  if (fromCookie) return fromCookie;
  return request.headers.get(PARTICIPANT_TOKEN_HEADER) || undefined;
}

/** A write from another site is refused: the cookie must only act for this site's own pages. */
function isCrossOrigin(request: Request): boolean {
  if (request.method === 'GET') return false;
  const origin = request.headers.get('origin');
  return origin !== null && origin !== new URL(request.url).origin;
}

async function readBody(
  request: Request
): Promise<string | null | 'too-large'> {
  if (request.method === 'GET' || request.method === 'HEAD') return null;
  const text = await request.text();
  if (text === '') return null;
  return new TextEncoder().encode(text).length > MAX_BODY_BYTES
    ? 'too-large'
    : text;
}

interface UpstreamCall {
  method: string;
  path: string;
  token?: string;
  clientIp: string;
  body?: string | null;
}

function callUpstream(
  config: UpstreamConfig,
  call: UpstreamCall
): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    [CLIENT_IP_HEADER]: call.clientIp,
  };
  if (call.token) headers[PARTICIPANT_TOKEN_HEADER] = call.token;
  // Every mutation carries a JSON body, `{}` when it has none: with no media type the API's CSRF
  // check takes it for a form post (403), and a media type without a body breaks its body limit.
  const isMutation = call.method !== 'GET';
  if (isMutation) headers['Content-Type'] = 'application/json';
  return fetch(`${config.baseUrl}${call.path}`, {
    method: call.method,
    headers,
    body: isMutation ? (call.body ?? '{}') : undefined,
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
}

/** The token a request ended up with, to hand back to the app (it has no cookie). */
interface TokenHandout {
  issued?: string;
}

function keepToken(
  input: ProxyInput,
  handout: TokenHandout,
  token: string
): void {
  const { cookies, request } = input;
  if (isAppRequest(request)) {
    handout.issued = token;
    return;
  }
  cookies.set(PARTICIPANT_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: new URL(request.url).protocol === 'https:',
    path: '/',
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

/** The anonymous participant of this browser (D-62), created on its first write. */
async function createParticipant(
  config: UpstreamConfig,
  input: ProxyInput,
  handout: TokenHandout
): Promise<string | Response> {
  const response = await callUpstream(config, {
    method: 'POST',
    path: '/participants',
    clientIp: input.clientAddress,
    body: JSON.stringify({
      locale: input.locale,
      client: isAppRequest(input.request) ? APP_CLIENT : 'web',
    }),
  });
  if (!response.ok) return passThrough(response);
  const { token } = (await response.json()) as { token: string };
  keepToken(input, handout, token);
  return token;
}

/**
 * A bad Google ID token is also a 401, but the participant is fine: replacing it with a new
 * anonymous one would lose the visitor's progress.
 */
async function isRejectedGoogleToken(response: Response): Promise<boolean> {
  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as { code?: string } | null;
  return body?.code === GOOGLE_TOKEN_INVALID_CODE;
}

async function passThrough(response: Response): Promise<Response> {
  const body = response.status === 204 ? null : await response.text();
  return new Response(body, {
    status: response.status,
    headers: {
      'Content-Type':
        response.headers.get('Content-Type') ?? 'application/json',
    },
  });
}

/** Keeps a token the API hands out (sign-in on a new device) and answers only the participant. */
async function withIssuedToken(
  response: Response,
  input: ProxyInput,
  handout: TokenHandout
): Promise<Response> {
  const session = (await response.json()) as {
    token: string;
    participant: object;
  };
  keepToken(input, handout, session.token);
  // The app gets the token in the body too: it is the one that has to keep it.
  return json(
    response.status,
    handout.issued
      ? { ...session.participant, token: session.token }
      : session.participant
  );
}

function withHandout(response: Response, handout: TokenHandout): Response {
  if (handout.issued)
    response.headers.set(PARTICIPANT_TOKEN_HEADER, handout.issued);
  return response;
}

async function forward(
  config: UpstreamConfig,
  input: ProxyInput,
  body: string | null
): Promise<Response> {
  const { route, cookies, request } = input;
  const handout: TokenHandout = {};
  let token = readParticipantToken(request, cookies);
  if (route.access === 'existing' && !token)
    return json(401, { code: 'no_participant' });
  if (route.access === 'create' && !token) {
    const created = await createParticipant(config, input, handout);
    if (created instanceof Response) return created;
    token = created;
  }
  const call = {
    method: route.method,
    path: route.upstreamPath,
    clientIp: input.clientAddress,
    body,
  };
  let response = await callUpstream(config, {
    ...call,
    token: route.access === 'none' ? undefined : token,
  });
  // The participant was erased (by the CRM or another device): start a new anonymous one.
  if (
    response.status === 401 &&
    route.access === 'create' &&
    !(await isRejectedGoogleToken(response))
  ) {
    const created = await createParticipant(config, input, handout);
    if (created instanceof Response) return created;
    response = await callUpstream(config, { ...call, token: created });
  }
  if (response.status === 401 && route.access === 'existing')
    cookies.delete(PARTICIPANT_COOKIE, { path: '/' });
  if (response.ok && route.issuesToken)
    return withHandout(
      await withIssuedToken(response, input, handout),
      handout
    );
  if (response.ok && route.clearsToken)
    cookies.delete(PARTICIPANT_COOKIE, { path: '/' });
  return withHandout(await passThrough(response), handout);
}

/** Forwards one allowed participant call; every answer is `no-store`. */
export async function proxyParticipantRequest(
  input: ProxyInput,
  env: Readonly<Record<string, string | undefined>> = process.env
): Promise<Response> {
  const config = readUpstreamConfig(env);
  if (!config) return json(503, { code: 'challenge_unavailable' });
  if (isCrossOrigin(input.request)) return json(403, { code: 'cross_origin' });
  const body = await readBody(input.request);
  if (body === 'too-large') return json(413, { code: 'too_large' });
  try {
    return await forward(config, input, body);
  } catch {
    return json(502, { code: 'upstream_unavailable' });
  }
}
