import { isProductionRequest } from '@ancla/utils';
import type { APIRoute } from 'astro';
import { buildRobotsTxt } from 'src/utils/buildRobotsTxt';

export const GET: APIRoute = ({ url, site }) => {
  const siteUrl = (site ?? url).origin;
  return new Response(
    buildRobotsTxt({
      indexable: isProductionRequest({ requestUrl: url, siteUrl }),
      siteUrl,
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
