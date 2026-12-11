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
const PARTICIPANT_TOKEN_HEADER = 'x-participant-token';
const CLIENT_IP_HEADER = 'x-challenge-client-ip';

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

function keepToken(
  cookies: AstroCookies,
  request: Request,
  token: string
): void {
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
  input: ProxyInput
): Promise<string | Response> {
  const response = await callUpstream(config, {
    method: 'POST',
    path: '/participants',
    clientIp: input.clientAddress,
    body: JSON.stringify({ locale: input.locale, client: 'web' }),
  });
  if (!response.ok) return passThrough(response);
  const { token } = (await response.json()) as { token: string };
  keepToken(input.cookies, input.request, token);
  return token;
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
  input: ProxyInput
): Promise<Response> {
  const session = (await response.json()) as {
    token: string;
    participant: unknown;
  };
  keepToken(input.cookies, input.request, session.token);
  return json(response.status, session.participant);
}

async function forward(
  config: UpstreamConfig,
  input: ProxyInput,
  body: string | null
): Promise<Response> {
  const { route, cookies } = input;
  let token = cookies.get(PARTICIPANT_COOKIE)?.value;
  if (route.access === 'existing' && !token)
    return json(401, { code: 'no_participant' });
  if (route.access === 'create' && !token) {
    const created = await createParticipant(config, input);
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
  if (response.status === 401 && route.access === 'create') {
    const created = await createParticipant(config, input);
    if (created instanceof Response) return created;
    response = await callUpstream(config, { ...call, token: created });
  }
  if (response.status === 401 && route.access === 'existing')
    cookies.delete(PARTICIPANT_COOKIE, { path: '/' });
  if (response.ok && route.issuesToken) return withIssuedToken(response, input);
  if (response.ok && route.clearsToken)
    cookies.delete(PARTICIPANT_COOKIE, { path: '/' });
  return passThrough(response);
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
