import { describe, expect, test } from 'bun:test';
import type { TokenOutcome } from '@ancla/content';
import { handleNewsletterToken } from './handleNewsletterToken';

const ORIGIN = 'https://example.org';

function post(path: string, fields: Record<string, string> = {}) {
  const url = new URL(`${ORIGIN}${path}`);
  return {
    url,
    request: new Request(url, {
      method: 'POST',
      body: new URLSearchParams(fields),
    }),
  };
}

function runner(outcome: TokenOutcome = 'ok') {
  const tokens: string[] = [];
  return {
    tokens,
    run: async (token: string) => {
      tokens.push(token);
      return outcome;
    },
  };
}

describe('handleNewsletterToken', () => {
  test('a GET never acts: it sends the person to the page with the token', async () => {
    const { tokens, run } = runner();
    const url = new URL(`${ORIGIN}/api/newsletter/unsubscribe?token=a.b`);
    const response = await handleNewsletterToken(
      { url, request: new Request(url) },
      'unsubscribe',
      run
    );
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/newsletter/baja?token=a.b');
    expect(tokens).toEqual([]);
  });

  test('the button of the page runs the action and redirects without the token', async () => {
    const { tokens, run } = runner('ok');
    const response = await handleNewsletterToken(
      post('/api/newsletter/confirm', { token: 'abc', locale: 'en' }),
      'confirm',
      run
    );
    expect(tokens).toEqual(['abc']);
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(
      '/en/newsletter/confirmar?estado=ok'
    );
  });

  test('an invalid token redirects with the invalid state', async () => {
    const { run } = runner('invalid');
    const response = await handleNewsletterToken(
      post('/api/newsletter/unsubscribe', { token: 'x' }),
      'unsubscribe',
      run
    );
    expect(response.headers.get('location')).toBe(
      '/newsletter/baja?estado=invalido'
    );
  });

  test('a failure keeps the token so the page can try again', async () => {
    const { run } = runner('failed');
    const response = await handleNewsletterToken(
      post('/api/newsletter/confirm', { token: 'abc', locale: 'pt' }),
      'confirm',
      run
    );
    expect(response.headers.get('location')).toBe(
      '/pt/newsletter/confirmar?token=abc&estado=error'
    );
  });

  test('a missing token redirects with the invalid state and runs nothing', async () => {
    const { tokens, run } = runner();
    const response = await handleNewsletterToken(
      post('/api/newsletter/confirm', {}),
      'confirm',
      run
    );
    expect(response.headers.get('location')).toBe(
      '/newsletter/confirmar?estado=invalido'
    );
    expect(tokens).toEqual([]);
  });

  test('an unknown locale falls back to the default language', async () => {
    const { run } = runner();
    const response = await handleNewsletterToken(
      post('/api/newsletter/confirm', { token: 't', locale: 'fr' }),
      'confirm',
      run
    );
    expect(response.headers.get('location')).toBe(
      '/newsletter/confirmar?estado=ok'
    );
  });

  test('the one-click post of a mail client takes the token from the query and answers 200', async () => {
    const { tokens, run } = runner('ok');
    const response = await handleNewsletterToken(
      post('/api/newsletter/unsubscribe?token=a.b', {
        'List-Unsubscribe': 'One-Click',
      }),
      'unsubscribe',
      run
    );
    expect(response.status).toBe(200);
    expect(tokens).toEqual(['a.b']);
  });

  test('the one-click post with an invalid token still answers 200 (nothing to retry)', async () => {
    const { run } = runner('invalid');
    const response = await handleNewsletterToken(
      post('/api/newsletter/unsubscribe?token=bad', {
        'List-Unsubscribe': 'One-Click',
      }),
      'unsubscribe',
      run
    );
    expect(response.status).toBe(200);
  });

  test('the one-click post answers 400 when the API failed, so the client may retry', async () => {
    const { run } = runner('failed');
    const response = await handleNewsletterToken(
      post('/api/newsletter/unsubscribe?token=a.b', {
        'List-Unsubscribe': 'One-Click',
      }),
      'unsubscribe',
      run
    );
    expect(response.status).toBe(400);
  });
});
