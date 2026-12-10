import type { SiteConfig } from '@ancla/content';

/**
 * Takes out of service the sections that are switched on but have nothing public to show, so the
 * site never links to an empty page (nav, footer, sitemap, llms) and the address answers 404.
 * Today: podcasts without any published show. `countShows` failing counts as none.
 */
export async function hideEmptySections(
  site: SiteConfig,
  countShows: () => Promise<number>
): Promise<SiteConfig> {
  if (site.sections.podcasts !== 'active') return site;
  const shows = await countShows().catch(() => 0);
  if (shows > 0) return site;
  return { ...site, sections: { ...site.sections, podcasts: 'outOfService' } };
}
