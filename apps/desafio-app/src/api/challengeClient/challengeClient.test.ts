import { describe, expect, test } from 'bun:test';
import type { TokenStore } from '../tokenStore';
import { ChallengeApiError, createChallengeClient } from './challengeClient';

function memoryStore(initial: string | null = null): TokenStore & {
  value: () => string | null;
} {
  let token = initial;
  return {
    get: async () => token,
    set: async (value) => {
      token = value;
    },
    clear: async () => {
      token = null;
    },
    value: () => token,
  };
}

interface Seen {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

function setup(
  answer: Response | (() => Response),
  token: string | null = null
) {
  const seen: Seen[] = [];
  const store = memoryStore(token);
  const fetchImpl = (async (url: string, init: RequestInit) => {
    seen.push({
      url,
      method: init.method ?? 'GET',
      headers: init.headers as Record<string, string>,
      body: init.body as string | undefined,
    });
    return typeof answer === 'function' ? answer() : answer;
  }) as unknown as typeof fetch;
  const client = createChallengeClient({
    baseUrl: 'https://desafio.test',
    tokenStore: store,
    fetchImpl,
  });
  return { client, seen, store };
}

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, ...init });

describe('createChallengeClient', () => {
  test('marks every call as the app and sends the stored token', async () => {
    const { client, seen } = setup(json({ registered: false }), 'abc');
    await client.loadMe();
    expect(seen[0]?.url).toBe('https://desafio.test/api/challenge/me');
    expect(seen[0]?.headers['x-desafio-client']).toBe('android');
    expect(seen[0]?.headers['x-participant-token']).toBe('abc');
  });

  test('sends no token header before the first write', async () => {
    const { client, seen } = setup(json({}));
    await client.loadContent('pt');
    expect(seen[0]?.url).toBe(
      'https://desafio.test/api/challenge/content?locale=pt'
    );
    expect(seen[0]?.headers['x-participant-token']).toBeUndefined();
  });

  test('keeps the token the BFF hands back in the header', async () => {
    const { client, store } = setup(
      json({ entries: [] }, { headers: { 'x-participant-token': 'fresh' } })
    );
    await client.markDayRead(3, 'es');
    expect(store.value()).toBe('fresh');
  });

  test('marks a day read with an empty body', async () => {
    const { client, seen } = setup(json({}));
    await client.markDayRead(4, 'es');
    expect(seen[0]?.method).toBe('PUT');
    expect(seen[0]?.url).toContain('/progress/4?locale=es');
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({});
  });

  test('asks for a devotional whose quiz is graded on the server', async () => {
    const { client, seen } = setup(json({ slug: 'luz' }));
    await client.loadDevotional('luz', 'pt');
    expect(seen[0]?.url).toBe(
      'https://desafio.test/api/challenge/devotionals/luz?locale=pt&grading=server'
    );
  });

  test('drives a quiz attempt through the BFF routes', async () => {
    const { client, seen } = setup(json({ status: 'not_started' }));
    await client.loadQuiz(5);
    await client.startQuiz(5, 'es');
    await client.leaveQuiz('attempt-1');
    await client.submitQuiz('attempt-1', [0, null]);
    expect(seen.map((call) => `${call.method} ${call.url}`)).toEqual([
      'GET https://desafio.test/api/challenge/quiz/5',
      'POST https://desafio.test/api/challenge/quiz/5/start?locale=es',
      'POST https://desafio.test/api/challenge/quiz/attempt-1/leave',
      'POST https://desafio.test/api/challenge/quiz/attempt-1/submit',
    ]);
    expect(JSON.parse(seen[3]?.body ?? '')).toEqual({ answers: [0, null] });
  });

  test('a quiz is not started for someone the server does not know', async () => {
    const { client } = setup(json({ code: 'no_participant' }, { status: 401 }));
    expect(await client.loadQuiz(5)).toEqual({ status: 'not_started' });
  });

  test('stores the token of a verified code and returns only the participant', async () => {
    const me = {
      registered: true,
      email: 'a@b.co',
      displayName: null,
      locale: 'es',
      showNameInRanking: false,
    };
    const { client, store } = setup(json({ ...me, token: 'device' }));
    const participant = await client.verifyEmailCode('a@b.co', '123456', 'es');
    expect(store.value()).toBe('device');
    expect(participant).toEqual(me);
  });

  test('finishes a Google sign-in and keeps the token that comes back', async () => {
    const me = {
      registered: true,
      email: 'a@b.co',
      displayName: null,
      locale: 'es',
      showNameInRanking: false,
    };
    const { client, store, seen } = setup(
      json({ ...me, token: 'google-device' }),
      'old'
    );
    const participant = await client.finishGoogleSignIn(
      'proof',
      'secret',
      'es'
    );
    expect(seen[0]?.url).toBe(
      'https://desafio.test/api/challenge/google/finish?locale=es'
    );
    expect(JSON.parse(seen[0]?.body ?? '{}')).toEqual({
      handoff: 'proof',
      verifier: 'secret',
    });
    expect(store.value()).toBe('google-device');
    expect(participant).toEqual(me);
  });

  test('starts a Google sign-in as the app and returns the page to open', async () => {
    const { client, seen } = setup(
      json({ url: 'https://google.test/auth' }),
      'mine'
    );
    expect(await client.startGoogleSignIn('hash', 'es')).toBe(
      'https://google.test/auth'
    );
    expect(seen[0]?.url).toBe(
      'https://desafio.test/api/challenge/google/start?locale=es'
    );
    expect(JSON.parse(seen[0]?.body ?? '{}')).toEqual({
      target: 'app',
      challenge: 'hash',
    });
  });

  test('a rejected Google proof does not forget the device token', async () => {
    const { client, store } = setup(
      json({ code: 'google_token_invalid' }, { status: 401 }),
      'mine'
    );
    const error = await client
      .finishGoogleSignIn('bad', 'secret', 'es')
      .catch((e) => e);
    expect((error as ChallengeApiError).code).toBe('google_token_invalid');
    expect(store.value()).toBe('mine');
  });

  test('reads a 401 on the participant routes as "not started" and forgets the token', async () => {
    const { client, store } = setup(
      json({ code: 'no_participant' }, { status: 401 }),
      'stale'
    );
    expect(await client.loadProgress()).toBeNull();
    expect(store.value()).toBeNull();
  });

  test('a missing devotional is null; other errors throw with the status', async () => {
    const missing = setup(json({}, { status: 404 }));
    expect(await missing.client.loadDevotional('x', 'es')).toBeNull();
    const broken = setup(
      json({ code: 'upstream_unavailable' }, { status: 502 })
    );
    const error = await broken.client.loadContent('es').catch((e) => e);
    expect(error).toBeInstanceOf(ChallengeApiError);
    expect((error as ChallengeApiError).status).toBe(502);
  });

  test('asks for a ranking week in the path', async () => {
    const { client, seen } = setup(json({ top: [] }));
    await client.loadRanking();
    await client.loadRanking(2);
    expect(seen[0]?.url.endsWith('/ranking')).toBe(true);
    expect(seen[1]?.url.endsWith('/ranking/2')).toBe(true);
  });

  test('deleting the account clears the token', async () => {
    const { client, store } = setup(new Response(null, { status: 204 }), 'tok');
    await client.deleteMe();
    expect(store.value()).toBeNull();
  });
});

test('loads a Bible chapter from the BFF, null when it does not exist', async () => {
  const urls: string[] = [];
  const client = createChallengeClient({
    baseUrl: 'https://desafio.test',
    tokenStore: {
      get: async () => null,
      set: async () => undefined,
      clear: async () => undefined,
    },
    fetchImpl: (async (url: string) => {
      urls.push(url);
      return url.endsWith('/99')
        ? new Response(null, { status: 404 })
        : Response.json({ reference: 'Mateo 11', blocks: [] });
    }) as unknown as typeof fetch,
  });
  expect((await client.loadBibleChapter('NBLA', 'Matt', 11))?.reference).toBe(
    'Mateo 11'
  );
  expect(await client.loadBibleChapter('NBLA', 'Matt', 99)).toBeNull();
  expect(urls[0]).toBe('https://desafio.test/api/bible/NBLA/Matt/11');
});

describe('church routes', () => {
  test('talks to the church routes of the BFF', async () => {
    const { client, seen } = setup(
      json({ church: null, adminRole: null }),
      'abc'
    );
    await client.loadMyChurch();
    await client.joinChurch('ANCLA7');
    await client.loadChurchRanking(2);
    expect(seen.map((call) => `${call.method} ${call.url}`)).toEqual([
      'GET https://desafio.test/api/challenge/me/church',
      'PUT https://desafio.test/api/challenge/me/church',
      'GET https://desafio.test/api/challenge/ranking/church/2',
    ]);
    expect(JSON.parse(seen[1]?.body ?? '{}')).toEqual({ code: 'ANCLA7' });
  });

  test('an administrator context answers null for who is not one', async () => {
    const { client } = setup(
      json({ code: 'not_admin' }, { status: 403 }),
      'abc'
    );
    expect(await client.loadAdminContext()).toBeNull();
  });

  test('the admin ranking narrows to one church in the path', async () => {
    const church = '0197c0de-1234-7abc-8def-0123456789ab';
    const { client, seen } = setup(json({ days: [], items: [] }), 'abc');
    await client.loadAdminRanking(church);
    await client.loadAdminPenalties();
    expect(seen[0]?.url).toBe(
      `https://desafio.test/api/challenge/admin/ranking/${church}`
    );
    expect(seen[1]?.url).toBe(
      'https://desafio.test/api/challenge/admin/penalties'
    );
  });
});
