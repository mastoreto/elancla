import { getChallenge } from '@ancla/content';
import type { APIRoute } from 'astro';
import { devotionalPath, locales, localizePath } from 'src/i18n';

/** Home and readings in every language (the Bible's text is licensed: never indexed) plus the published devotionals of the active edition. */
export const GET: APIRoute = async ({ url, site }) => {
  const origin = (site ?? url).origin;
  const challenges = await Promise.all(
    locales.map((locale) => getChallenge(locale))
  );
  const paths = new Set<string>();
  challenges.forEach((challenge, index) => {
    const locale = locales[index];
    if (!locale || !challenge.edition) return;
    for (const path of ['/', '/lecturas'])
      paths.add(localizePath(path, locale));
    for (const devotional of challenge.devotionals) {
      if (devotional.slug && devotional.locale === locale) {
        paths.add(devotionalPath(devotional.slug, locale));
      }
    }
  });
  const urls = [...paths]
    .map(
      (path) => `  <url><loc>${new URL(path, origin).toString()}</loc></url>`
    )
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control':
          'public, max-age=0, s-maxage=3600, stale-while-revalidate=600',
      },
    }
  );
};
