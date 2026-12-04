import { getSiteConfig } from '@ancla/content';
import type { APIRoute } from 'astro';
import { buildRobotsTxt } from 'src/utils/buildRobotsTxt';
import { isProductionRequest } from 'src/utils/isProductionRequest';

export const GET: APIRoute = async ({ locals, url }) => {
  const site = locals.site ?? (await getSiteConfig());
  return new Response(
    buildRobotsTxt({
      indexable: isProductionRequest({ requestUrl: url, siteUrl: site.url }),
      siteUrl: site.url,
    }),
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control':
          'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      },
    }
  );
};
