/** Only the real site is indexed; any other deployment asks crawlers to stay out. */
export function buildRobotsTxt({
  indexable,
  siteUrl,
}: {
  indexable: boolean;
  siteUrl: string;
}): string {
  if (!indexable) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', siteUrl).toString()}\n`;
}
