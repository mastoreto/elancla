/**
 * The CDN keeps a public page a minute and may serve it stale one more while it re-renders: the
 * site settings behind it are already held a minute in memory, so a change in iEkklesia (status,
 * sections, texts) still shows within about two. Without it every visit runs the SSR function
 * and, when cold, wakes the API too (Vercel Active CPU).
 */
export const PUBLIC_PAGE_CACHE_CONTROL =
  'public, max-age=0, s-maxage=60, stale-while-revalidate=60';

const HTML_CONTENT_TYPE = 'text/html';
const OK = 200;

/**
 * Marks a rendered page as cacheable by the CDN. Only a plain GET of an HTML 200 changes: pages
 * with a query (newsletter tokens, filters), responses that set cookies or already state their own
 * `Cache-Control` (preview, offline) pass through.
 */
export function markCacheable(request: Request, response: Response): Response {
  const isPage = response.headers
    .get('content-type')
    ?.startsWith(HTML_CONTENT_TYPE);
  const cacheable =
    request.method === 'GET' &&
    new URL(request.url).search === '' &&
    response.status === OK &&
    isPage &&
    !response.headers.has('Set-Cookie') &&
    !response.headers.has('Cache-Control');
  if (cacheable)
    response.headers.set('Cache-Control', PUBLIC_PAGE_CACHE_CONTROL);
  return response;
}
