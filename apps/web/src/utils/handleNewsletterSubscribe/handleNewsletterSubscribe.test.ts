import { describe, expect, test } from 'bun:test';
import type { SubscribeNewsletterBody, SubscribeOutcome } from '@ancla/content';
import { handleNewsletterSubscribe } from './handleNewsletterSubscribe';

const VALID = {
  email: 'ana@example.org',
  name: 'Ana',
  locale: 'es',
  source: '/blog',
  consentVersion: '2026-12',
  consent: true,
  website: '',
};

function jsonRequest(body: unknown, headers: Record<string, string> = {}) {
  return {
    request: new Request('https://example.org/api/newsletter', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    clientAddress: '203.0.113.7',
  };
}

function formRequest(fields: Record<string, string>) {
  return {
    request: new Request('https://example.org/api/newsletter', {
      method: 'POST',
      body: new URLSearchParams(fields),
    }),
    clientAddress: '203.0.113.7',
  };
}

function subscriber(outcome: SubscribeOutcome = 'accepted') {
  const calls: SubscribeNewsletterBody[] = [];
  return {
    calls,
    subscribe: async (body: SubscribeNewsletterBody) => {
      calls.push(body);
      return outcome;
    },
  };
}

describe('handleNewsletterSubscribe', () => {
  test('a valid sign-up answers 202 and sends the server address and user agent', async () => {
    const { calls, subscribe } = subscriber();
    const response = await handleNewsletterSubscribe(
      jsonRequest(VALID, { 'user-agent': 'Mozilla/5.0' }),
      subscribe
    );
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ accepted: true });
    expect(calls).toEqual([
      {
        email: 'ana@example.org',
        name: 'Ana',
        locale: 'es',
        source: '/blog',
        consentVersion: '2026-12',
        ip: '203.0.113.7',
        userAgent: 'Mozilla/5.0',
      },
    ]);
  });

  test('the address of the body can not be forged: the request one is used', async () => {
    const { calls, subscribe } = subscriber();
    await handleNewsletterSubscribe(
      jsonRequest({ ...VALID, ip: '9.9.9.9' }),
      subscribe
    );
    expect(calls[0]?.ip).toBe('203.0.113.7');
  });

  test('a filled honeypot answers success without calling the API', async () => {
    const { calls, subscribe } = subscriber();
    const response = await handleNewsletterSubscribe(
      jsonRequest({ ...VALID, website: 'https://spam.example' }),
      subscribe
    );
    expect(response.status).toBe(202);
    expect(calls).toEqual([]);
  });

  test('the honeypot wins even when the rest of the body is invalid', async () => {
    const { calls, subscribe } = subscriber();
    const response = await handleNewsletterSubscribe(
      jsonRequest({ website: 'x' }),
      subscribe
    );
    expect(response.status).toBe(202);
    expect(calls).toEqual([]);
  });

  test.each([
    ['not json', 'nope'],
    ['no email', { ...VALID, email: undefined }],
    ['an email that is not one', { ...VALID, email: 'ana' }],
    ['no consent', { ...VALID, consent: undefined }],
    ['consent that is false', { ...VALID, consent: false }],
    ['an unknown locale', { ...VALID, locale: 'fr' }],
    ['no consent version', { ...VALID, consentVersion: '' }],
    ['a huge name', { ...VALID, name: 'a'.repeat(500) }],
  ])('%s answers 400 and calls nothing', async (_name, body) => {
    const { calls, subscribe } = subscriber();
    const response = await handleNewsletterSubscribe(
      jsonRequest(body),
      subscribe
    );
    expect(response.status).toBe(400);
    expect(calls).toEqual([]);
  });

  test('an empty name is sent as no name and a long source is cut to the contract bound', async () => {
    const { calls, subscribe } = subscriber();
    await handleNewsletterSubscribe(
      jsonRequest({ ...VALID, name: '  ', source: `/blog/${'a'.repeat(300)}` }),
      subscribe
    );
    expect(calls[0]?.name).toBeUndefined();
    expect(calls[0]?.source).toHaveLength(120);
  });

  test.each([
    ['rateLimited', 429],
    ['unavailable', 409],
    ['failed', 502],
  ] as const)('the outcome %s answers %d', async (outcome, status) => {
    const { subscribe } = subscriber(outcome);
    const response = await handleNewsletterSubscribe(
      jsonRequest(VALID),
      subscribe
    );
    expect(response.status).toBe(status);
  });

  test('a plain form post redirects back to the page with the state', async () => {
    const { calls, subscribe } = subscriber();
    const response = await handleNewsletterSubscribe(
      formRequest({ ...VALID, consent: 'on', source: '/en/blog' }),
      subscribe
    );
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(
      '/en/blog?suscripcion=ok#newsletter'
    );
    expect(calls).toHaveLength(1);
  });

  test('a plain form without consent redirects with the invalid state', async () => {
    const { calls, subscribe } = subscriber();
    const { consent: _consent, ...withoutConsent } = VALID;
    const response = await handleNewsletterSubscribe(
      formRequest({ ...withoutConsent, consent: '' }),
      subscribe
    );
    expect(response.headers.get('location')).toBe(
      '/blog?suscripcion=invalido#newsletter'
    );
    expect(calls).toEqual([]);
  });

  test('the redirect never leaves the site', async () => {
    const { subscribe } = subscriber();
    for (const source of ['//evil.example', 'https://evil.example', '/a?b=c']) {
      const response = await handleNewsletterSubscribe(
        formRequest({ ...VALID, consent: 'on', source }),
        subscribe
      );
      expect(response.headers.get('location')).toBe(
        '/blog?suscripcion=ok#newsletter'
      );
    }
  });
});
