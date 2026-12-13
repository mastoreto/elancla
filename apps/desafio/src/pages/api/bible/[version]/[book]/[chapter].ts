import { fetchBibleChapter } from '@ancla/content';
import type { APIRoute } from 'astro';
import { youVersionAppKey } from 'src/lib/bibleChapter';
import { parseBibleRequest } from 'src/utils/parseBibleRequest';

// YouVersion lets a chapter be kept as long as its own Cache-Control (an hour): the CDN does that,
// and nothing stores the licensed text anywhere else.
const CACHE_CONTROL = 'public, max-age=3600, s-maxage=3600';

/**
 * A chapter of the Bible for the site's reader and the app (D-63: the app only talks to this BFF).
 * The YouVersion App Key stays on the server.
 */
export const GET: APIRoute = async ({ params }) => {
  const request = parseBibleRequest(params);
  const appKey = youVersionAppKey();
  if (!request) return new Response(null, { status: 404 });
  if (!appKey) return new Response(null, { status: 503 });
  try {
    const chapter = await fetchBibleChapter({ appKey, ...request });
    if (!chapter) return new Response(null, { status: 404 });
    return Response.json(chapter, {
      headers: { 'Cache-Control': CACHE_CONTROL },
    });
  } catch {
    return new Response(null, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
};
