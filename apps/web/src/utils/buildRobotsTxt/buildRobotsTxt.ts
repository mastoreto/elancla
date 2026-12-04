/**
 * Production is open to every crawler, search and AI alike: the church wants to be known and
 * quoted. Any other deployment (staging, previews) closes everything so it is never indexed.
 */
export function buildRobotsTxt(input: {
  indexable: boolean;
  siteUrl: string;
}): string {
  if (!input.indexable) return 'User-agent: *\nDisallow: /\n';
  const sitemap = new URL('/sitemap.xml', input.siteUrl).toString();
  return [
    '# Everything is open: search engines, AI search and AI training crawlers (GPTBot, ClaudeBot,',
    '# Google-Extended, Applebot-Extended, CCBot...). The church wants to be known and quoted.',
    'User-agent: *',
    'Allow: /',
    'Disallow: /404',
    'Disallow: /api/',
    '',
    `Sitemap: ${sitemap}`,
    '',
  ].join('\n');
}
