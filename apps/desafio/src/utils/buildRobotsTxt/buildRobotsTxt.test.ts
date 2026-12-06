import { describe, expect, test } from 'bun:test';
import { buildRobotsTxt } from './buildRobotsTxt';

describe('buildRobotsTxt', () => {
  test('points to the sitemap on the real site', () => {
    expect(
      buildRobotsTxt({ indexable: true, siteUrl: 'https://desafio.example' })
    ).toContain('Sitemap: https://desafio.example/sitemap.xml');
  });

  test('closes every other deployment', () => {
    expect(
      buildRobotsTxt({ indexable: false, siteUrl: 'https://x' })
    ).toContain('Disallow: /');
  });
});
