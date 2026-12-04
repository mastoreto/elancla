import { describe, expect, test } from 'bun:test';
import { handlePreviewAccess } from './handlePreviewAccess';

const post = (fields: Record<string, string>) => {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return {
    request: new Request('https://x.test/api/preview', {
      method: 'POST',
      body,
    }),
    clientAddress: '203.0.113.7',
  };
};

describe('handlePreviewAccess', () => {
  test('a right key returns the token and goes back to the page', async () => {
    let seen: [string, string] | null = null;
    const result = await handlePreviewAccess(
      post({ key: 'clave-buena', return: '/blog' }),
      async (key, ip) => {
        seen = [key, ip];
        return { ok: true, token: 'tok' };
      }
    );
    expect(result).toEqual({ location: '/blog', token: 'tok' });
    expect(seen).toEqual(['clave-buena', '203.0.113.7']);
  });

  test('a refused key goes back with its reason', async () => {
    const refuse =
      (reason: 'wrongKey' | 'rateLimited' | 'failed') => async () =>
        ({ ok: false, reason }) as const;
    const input = () => post({ key: 'x', return: '/pt/blog' });
    expect(
      (await handlePreviewAccess(input(), refuse('wrongKey'))).location
    ).toBe('/pt/blog?vista-previa=clave-incorrecta');
    expect(
      (await handlePreviewAccess(input(), refuse('rateLimited'))).location
    ).toBe('/pt/blog?vista-previa=limite');
  });

  test('no key never calls the API, and a foreign return path falls back home', async () => {
    const result = await handlePreviewAccess(
      post({ return: '//evil.test' }),
      async () => {
        throw new Error('called');
      }
    );
    expect(result).toEqual({ location: '/?vista-previa=clave-incorrecta' });
  });
});
