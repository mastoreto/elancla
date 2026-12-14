import { afterEach, describe, expect, test } from 'bun:test';
import type { AstroCookies } from 'astro';
import { handleGoogleCallback } from './googleCallback';

const ENV = {
  API_URL: 'https://api.test',
  CHALLENGE_SITE_API_KEY: 'key',
  SITE_CHURCH_SLUG: 'iglesia',
};
const CALLBACK = 'https://desafio.test/api/challenge/google/callback';
const realFetch = globalThis.fetch;

interface UpstreamCall {
  url: string;
  headers: Record<string, string>;
  body: string | null;
}

function fakeCookies(initial: Record<string, string>) {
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
      headers: init.headers as Record<string, string>,
      body: (init.body as string | undefined) ?? null,
    };
    calls.push(call);
    return answer(call);
  }) as unknown as typeof fetch;
  return calls;
}

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

async function run(
  query: string,
  initialCookies: Record<string, string> = {},
  env: Record<string, string> = ENV
) {
  const { cookies, jar } = fakeCookies(initialCookies);
  const response = await handleGoogleCallback(
    {
      request: new Request(`${CALLBACK}${query}`),
      cookies,
      clientAddress: '1.2.3.4',
    },
    env
  );
  return { response, jar, location: response.headers.get('Location') };
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('handleGoogleCallback', () => {
  test('exchanges with the site key only and hands the proof to the app', async () => {
    const calls = mockUpstream(() =>
      answer(200, { target: 'app', handoff: 'proof' })
    );
    const { response, location } = await run('?code=c&state=s', {
      desafio_participant: 'mine',
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(
      'https://api.test/api/public/v1/iglesia/challenge/google/exchange'
    );
    expect(calls[0]?.headers.Authorization).toBe('Bearer key');
    expect(calls[0]?.headers['x-participant-token']).toBeUndefined();
    expect(calls[0]?.body).toBe(JSON.stringify({ state: 's', code: 'c' }));
    expect(response.status).toBe(302);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(location).toBe('desafio://cuenta?google=proof');
  });

  test('a cancelled sign-in still asks where to return', async () => {
    const calls = mockUpstream(() =>
      answer(200, { target: 'app', handoff: null })
    );
    const { location } = await run('?error=access_denied&state=s');
    expect(calls[0]?.body).toBe(JSON.stringify({ state: 's' }));
    expect(location).toBe('desafio://cuenta?google_error=cancelled');
  });

  test('the web finishes as the cookie participant and keeps the new token', async () => {
    const calls = mockUpstream((call) =>
      call.url.endsWith('/google/exchange')
        ? answer(200, { target: 'web', handoff: 'proof' })
        : answer(200, { token: 'device-token', participant: { id: 'p1' } })
    );
    const { location, jar } = await run('?code=c&state=s', {
      desafio_participant: 'mine',
      desafio_google_locale: 'en',
    });
    expect(calls[1]?.url).toEndWith('/participants/google/finish');
    expect(calls[1]?.headers['x-participant-token']).toBe('mine');
    expect(calls[1]?.body).toBe(JSON.stringify({ handoff: 'proof' }));
    expect(jar.get('desafio_participant')).toBe('device-token');
    expect(jar.has('desafio_google_locale')).toBe(false);
    expect(location).toBe('/en/configuracion?google=ok');
  });

  test('a refused finish returns with an error and keeps the participant', async () => {
    mockUpstream((call) =>
      call.url.endsWith('/google/exchange')
        ? answer(200, { target: 'web', handoff: 'proof' })
        : answer(401, { code: 'google_token_invalid' })
    );
    const { location, jar } = await run('?code=c&state=s', {
      desafio_participant: 'mine',
    });
    expect(jar.get('desafio_participant')).toBe('mine');
    expect(location).toBe('/configuracion?google=error');
  });

  test('a browser without a participant does not finish', async () => {
    const calls = mockUpstream(() =>
      answer(200, { target: 'web', handoff: 'proof' })
    );
    const { location, jar } = await run('?code=c&state=s');
    expect(calls).toHaveLength(1);
    expect(jar.has('desafio_participant')).toBe(false);
    expect(location).toBe('/configuracion?google=error');
  });

  test('a cancelled web sign-in returns with an error', async () => {
    mockUpstream(() => answer(200, { target: 'web', handoff: null }));
    const { location } = await run('?error=access_denied&state=s', {
      desafio_google_locale: 'pt',
    });
    expect(location).toBe('/pt/configuracion?google=error');
  });

  test('any exchange failure returns to the settings page, never a raw error', async () => {
    for (const status of [401, 503, 500]) {
      mockUpstream(() => answer(status, { code: 'nope' }));
      const { response, location } = await run('?code=c&state=s');
      expect(response.status).toBe(302);
      expect(location).toBe('/configuracion?google=error');
    }
    globalThis.fetch = (() =>
      Promise.reject(new Error('down'))) as unknown as typeof fetch;
    expect((await run('?code=c&state=s')).location).toBe(
      '/configuracion?google=error'
    );
  });

  test('without a state or a site key nothing is called', async () => {
    const calls = mockUpstream(() => answer(200, {}));
    expect((await run('?code=c')).location).toBe('/configuracion?google=error');
    expect((await run('?code=c&state=s', {}, {})).location).toBe(
      '/configuracion?google=error'
    );
    expect(calls).toHaveLength(0);
  });

  test('an unknown remembered language falls back to the default', async () => {
    mockUpstream(() => answer(200, { target: 'web', handoff: null }));
    const { location } = await run('?state=s', {
      desafio_google_locale: '../evil',
    });
    expect(location).toBe('/configuracion?google=error');
  });
});
