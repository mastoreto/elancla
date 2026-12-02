import { describe, expect, test } from 'bun:test';
import { SITE_FALLBACK } from '@ancla/content';
import { buildBreadcrumbsLd, buildVideoLd } from './seo';

const base = {
  name: 'A sermon',
  description: 'About grace',
  thumbnailUrl: '/media/cover.webp',
  uploadDate: '2026-11-24T10:00:00.000Z',
  embedUrl: 'https://www.youtube-nocookie.com/embed/abc123?rel=0',
  url: 'https://iglesia.example.org/sermones/a-sermon',
  language: 'es-UY',
  site: { ...SITE_FALLBACK, url: 'https://iglesia.example.org' },
};

describe('buildVideoLd', () => {
  test('describes the video with the fields search engines require', () => {
    const ld = buildVideoLd({ ...base, duration: 'PT42M10S' });
    expect(ld['@type']).toBe('VideoObject');
    expect(ld.name).toBe('A sermon');
    expect(ld.description).toBe('About grace');
    expect(ld.uploadDate).toBe('2026-11-24T10:00:00.000Z');
    expect(ld.duration).toBe('PT42M10S');
    expect(ld.embedUrl).toBe(base.embedUrl);
    expect(ld.inLanguage).toBe('es-UY');
  });

  test('makes the thumbnail absolute and keeps absolute ones as they are', () => {
    expect(buildVideoLd(base).thumbnailUrl).toEqual([
      'https://iglesia.example.org/media/cover.webp',
    ]);
    expect(
      buildVideoLd({ ...base, thumbnailUrl: 'https://i.ytimg.com/vi/x/hq.jpg' })
        .thumbnailUrl
    ).toEqual(['https://i.ytimg.com/vi/x/hq.jpg']);
  });

  test('leaves out the duration when it is unknown', () => {
    expect('duration' in buildVideoLd(base)).toBe(false);
    expect('duration' in buildVideoLd({ ...base, duration: null })).toBe(false);
  });

  test('is valid JSON', () => {
    expect(() => JSON.parse(JSON.stringify(buildVideoLd(base)))).not.toThrow();
  });
});

describe('buildBreadcrumbsLd', () => {
  test('numbers the items from 1 with absolute URLs', () => {
    const ld = buildBreadcrumbsLd([
      { name: 'Home', url: '/' },
      { name: 'Sermons', url: 'https://iglesia.example.org/sermones' },
    ]);
    expect(ld?.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(ld?.itemListElement[1].item).toBe(
      'https://iglesia.example.org/sermones'
    );
  });
});
