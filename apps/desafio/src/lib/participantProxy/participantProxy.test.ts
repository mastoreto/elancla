import { afterEach, describe, expect, test } from 'bun:test';
import type { AstroCookies } from 'astro';
import { matchParticipantRoute } from 'src/utils/participantRoute';
import { proxyParticipantRequest } from './participantProxy';

const ENV = {
  API_URL: 'https://api.test',
  CHALLENGE_SITE_API_KEY: 'key',
  SITE_CHURCH_SLUG: 'iglesia',
};
const realFetch = globalThis.fetch;

interface UpstreamCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | null;
}

function fakeCookies(initial: Record<string, string> = {}) {
  const jar = new Map(Object.entries(initial));
  const cookies = {
    get: (name: string) => {
      const value = jar.get(name);
      return value === undefined ? undefined : { value };
    },
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  } as unknown as AstroCookies;
  return { cookies, jar };
}

function mockUpstream(
  answer: (call: UpstreamCall) => Response
): UpstreamCall[] {
  const calls: UpstreamCall[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const call = {
      url,
      method: init.method ?? 'GET',
      headers: init.headers as Record<string, string>,
      body: (init.body as string | undefined) ?? null,
    };
    calls.push(call);
    return answer(call);
  }) as unknown as typeof fetch;
  return calls;
}

async function run(
  method: string,
  path: string,
  options: {
    headers?: Record<string, string>;
    cookies?: Record<string, string>;
    body?: unknown;
  } = {}
) {
  const route = matchParticipantRoute(method, path);
  if (!route) throw new Error(`no route for ${method} ${path}`);
  const { cookies, jar } = fakeCookies(options.cookies);
  const request = new Request(`https://desafio.test/api/challenge/${path}`, {
    method,
    headers: options.headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const response = await proxyParticipantRequest(
    { request, route, cookies, clientAddress: '1.2.3.4', locale: 'es' },
    ENV
  );
  return { response, jar };
}

const created = () =>
  new Response(JSON.stringify({ token: 'new-token' }), { status: 201 });

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('proxyParticipantRequest, app mode', () => {
  test('reads the token from the header when there is no cookie', async () => {
    const calls = mockUpstream(() => new Response('{}', { status: 200 }));
    await run('GET', 'me', { headers: { 'x-participant-token': 'from-app' } });
    expect(calls[0]?.headers['x-participant-token']).toBe('from-app');
  });

  test('prefers the cookie over the header', async () => {
    const calls = mockUpstream(() => new Response('{}', { status: 200 }));
    await run('GET', 'me', {
      cookies: { desafio_participant: 'from-cookie' },
      headers: { 'x-participant-token': 'from-app' },
    });
    expect(calls[0]?.headers['x-participant-token']).toBe('from-cookie');
  });

  test('creates the participant as android and hands the token back in a header', async () => {
    const calls = mockUpstream((call) =>
      call.url.endsWith('/participants')
        ? created()
        : new Response('{}', { status: 200 })
    );
    const { response, jar } = await run('PUT', 'progress/3', {
      headers: { 'x-desafio-client': 'android' },
      body: {},
    });
    expect(JSON.parse(calls[0]?.body ?? '{}').client).toBe('android');
    expect(response.headers.get('x-participant-token')).toBe('new-token');
    expect(jar.size).toBe(0);
  });

  test('the web keeps its cookie and never receives the token', async () => {
    const calls = mockUpstream((call) =>
      call.url.endsWith('/participants')
        ? created()
        : new Response('{}', { status: 200 })
    );
    const { response, jar } = await run('PUT', 'progress/3', { body: {} });
    expect(JSON.parse(calls[0]?.body ?? '{}').client).toBe('web');
    expect(response.headers.get('x-participant-token')).toBeNull();
    expect(jar.get('desafio_participant')).toBe('new-token');
  });

  test('hands the app a new token after a 401 retry', async () => {
    let writes = 0;
    mockUpstream((call) => {
      if (call.url.endsWith('/participants')) return created();
      writes += 1;
      return writes === 1
        ? new Response('{}', { status: 401 })
        : new Response('{}', { status: 200 });
    });
    const { response } = await run('PUT', 'progress/3', {
      headers: {
        'x-desafio-client': 'android',
        'x-participant-token': 'stale',
      },
      body: {},
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('x-participant-token')).toBe('new-token');
  });

  const session = () =>
    new Response(
      JSON.stringify({ token: 'device-token', participant: { id: 'p1' } }),
      { status: 200 }
    );

  test('puts the verified token in the body only for the app', async () => {
    mockUpstream(session);
    const app = await run('POST', 'email-code/verify', {
      headers: { 'x-desafio-client': 'android', 'x-participant-token': 't' },
      body: { code: '123456' },
    });
    expect(await app.response.json()).toEqual({
      id: 'p1',
      token: 'device-token',
    });
    const web = await run('POST', 'email-code/verify', {
      cookies: { desafio_participant: 't' },
      body: { code: '123456' },
    });
    expect(await web.response.json()).toEqual({ id: 'p1' });
    expect(web.jar.get('desafio_participant')).toBe('device-token');
  });

  test('Google sign-in hands the session over like the code does', async () => {
    const calls = mockUpstream(session);
    const app = await run('POST', 'google', {
      headers: { 'x-desafio-client': 'android', 'x-participant-token': 't' },
      body: { idToken: 'jwt' },
    });
    expect(calls[0]?.url).toEndWith('/participants/google');
    expect(await app.response.json()).toEqual({
      id: 'p1',
      token: 'device-token',
    });
    const web = await run('POST', 'google', {
      cookies: { desafio_participant: 't' },
      body: { idToken: 'jwt' },
    });
    expect(web.jar.get('desafio_participant')).toBe('device-token');
  });

  test('a rejected Google token keeps the participant instead of replacing it', async () => {
    const calls = mockUpstream(
      () =>
        new Response(JSON.stringify({ code: 'google_token_invalid' }), {
          status: 401,
        })
    );
    const { response, jar } = await run('POST', 'google', {
      cookies: { desafio_participant: 'mine' },
      body: { idToken: 'forged' },
    });
    expect(response.status).toBe(401);
    expect(calls).toHaveLength(1);
    expect(jar.get('desafio_participant')).toBe('mine');
  });

  test('answers 401 to an existing-participant call without any token', async () => {
    mockUpstream(() => new Response('{}', { status: 200 }));
    const { response } = await run('GET', 'me');
    expect(response.status).toBe(401);
  });

  test('forwards the content routes with the key only', async () => {
    const calls = mockUpstream(() => new Response('{}', { status: 200 }));
    await run('GET', 'content', { headers: { 'x-desafio-client': 'android' } });
    expect(calls[0]?.url).toBe(
      'https://api.test/api/public/v1/iglesia/challenge?locale=es'
    );
    expect(calls[0]?.headers['x-participant-token']).toBeUndefined();
    expect(calls[0]?.headers.Authorization).toBe('Bearer key');
  });
});
