import { getLive, getSiteConfig } from '@ancla/content';
import type { APIRoute } from 'astro';
import { isSectionActive } from 'src/utils/isSectionActive';

// Polled by the site header (src/scripts/live). It is a proxy of the public API's live status
// (cached there for 60 s, "not live" if YouTube fails); the poller still reads `{ live, id, title }`.
// The CDN cache keeps the API traffic at ~1 call per minute.
const CACHE_CONTROL =
  // Browsers always revalidate (max-age=0); only the CDN keeps it for a minute.
  'public, max-age=0, s-maxage=60, stale-while-revalidate=30';

export const GET: APIRoute = async ({ locals }) => {
  const site = locals.site ?? (await getSiteConfig());
  // Without the sermons section there is nothing to link a live bar to.
  const status = isSectionActive(site.sections, 'sermons')
    ? await getLive()
    : null;
  const body = status?.live
    ? { live: true, id: status.videoId, title: status.title }
    : { live: false };

  return new Response(JSON.stringify(body), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': CACHE_CONTROL,
    },
  });
};
