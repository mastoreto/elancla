import { describe, expect, test } from 'bun:test';
import { markCacheable, PUBLIC_PAGE_CACHE_CONTROL } from './markCacheable';

const page = (init: ResponseInit = {}) =>
  new Response('<p>x</p>', {
    ...init,
    headers: { 'content-type': 'text/html; charset=utf-8', ...init.headers },
  });
const get = (path = '/es/') => new Request(`https://www.elancla.uy${path}`);

describe('markCacheable', () => {
  test('lets the CDN keep a plain public page', () => {
    const response = markCacheable(get(), page());
    expect(response.headers.get('Cache-Control')).toBe(
      PUBLIC_PAGE_CACHE_CONTROL
    );
  });

  test('never caches pages with a query, other methods, errors or non-HTML', () => {
    const cases: [Request, Response][] = [
      [get('/es/newsletter/confirmar?token=abc'), page()],
      [new Request('https://www.elancla.uy/es/', { method: 'POST' }), page()],
      [get(), page({ status: 404 })],
      [
        get(),
        new Response('{}', { headers: { 'content-type': 'application/json' } }),
      ],
    ];
    for (const [request, response] of cases) {
      expect(
        markCacheable(request, response).headers.has('Cache-Control')
      ).toBe(false);
    }
  });

  test('keeps responses that set cookies or state their own Cache-Control', () => {
    const withCookie = markCacheable(
      get(),
      page({ headers: { 'Set-Cookie': 'a=1' } })
    );
    expect(withCookie.headers.has('Cache-Control')).toBe(false);
    const preview = markCacheable(
      get(),
      page({ headers: { 'Cache-Control': 'private, no-store' } })
    );
    expect(preview.headers.get('Cache-Control')).toBe('private, no-store');
  });
});
