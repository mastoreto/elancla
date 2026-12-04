import { describe, expect, test } from 'bun:test';
import { buildRobotsTxt } from './buildRobotsTxt';

describe('buildRobotsTxt', () => {
  test('production is open and points to its own sitemap', () => {
    const robots = buildRobotsTxt({
      indexable: true,
      siteUrl: 'https://elancla.uy',
    });
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Sitemap: https://elancla.uy/sitemap.xml');
  });

  test('any other deployment closes everything and lists no sitemap', () => {
    const robots = buildRobotsTxt({
      indexable: false,
      siteUrl: 'https://elancla.uy',
    });
    expect(robots).toBe('User-agent: *\nDisallow: /\n');
  });
});
