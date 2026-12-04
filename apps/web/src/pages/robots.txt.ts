import { getSiteConfig } from '@ancla/content';
import type { APIRoute } from 'astro';
import { buildRobotsTxt } from 'src/utils/buildRobotsTxt';
import { isProductionDeployment } from 'src/utils/isProductionDeployment';

export const GET: APIRoute = async ({ locals }) => {
  const site = locals.site ?? (await getSiteConfig());
  return new Response(
    buildRobotsTxt({ indexable: isProductionDeployment(), siteUrl: site.url }),
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control':
          'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      },
    }
  );
};
