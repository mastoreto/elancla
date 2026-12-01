import { describe, expect, test } from 'bun:test';
import { SITE_FALLBACK } from '@ancla/content';
import { buildSermonVideoLd } from './buildSermonVideoLd';

const site = { ...SITE_FALLBACK, url: 'https://iglesia.example.org' };
const sermon = {
  title: 'Grace alone',
  summary: 'A sermon about grace.',
  seoDescription: null,
  videoId: 'abc123',
  cover: null,
  durationSeconds: 2530,
  uploadedAt: '2026-11-24T14:00:00.000Z',
  preachedOn: '2026-11-22',
};
const input = {
  sermon,
  canonical: 'https://iglesia.example.org/sermones/grace-alone',
  language: 'en-US',
  site,
};

describe('buildSermonVideoLd', () => {
  test('fills every field search engines ask for', () => {
    const ld = buildSermonVideoLd(input);
    expect(ld['@type']).toBe('VideoObject');
    expect(ld.name).toBe('Grace alone');
    expect(ld.description).toBe('A sermon about grace.');
    expect(ld.thumbnailUrl).toEqual([
      'https://i.ytimg.com/vi/abc123/hqdefault.jpg',
    ]);
    expect(ld.uploadDate).toBe('2026-11-24T14:00:00.000Z');
    expect(ld.duration).toBe('PT42M10S');
    expect(ld.embedUrl).toBe(
      'https://www.youtube-nocookie.com/embed/abc123?rel=0'
    );
    expect(ld.url).toBe(input.canonical);
  });

  test('prefers the SEO description over the summary', () => {
    const ld = buildSermonVideoLd({
      ...input,
      sermon: { ...sermon, seoDescription: 'For search engines' },
    });
    expect(ld.description).toBe('For search engines');
  });

  test('falls back to the title when there is no description at all', () => {
    const ld = buildSermonVideoLd({
      ...input,
      sermon: { ...sermon, summary: null },
    });
    expect(ld.description).toBe('Grace alone');
  });

  test('uses the preached day when the upload date is unknown', () => {
    const ld = buildSermonVideoLd({
      ...input,
      sermon: { ...sermon, uploadedAt: null },
    });
    expect(ld.uploadDate).toBe('2026-11-22');
  });

  test('leaves out the duration when it is unknown', () => {
    const ld = buildSermonVideoLd({
      ...input,
      sermon: { ...sermon, durationSeconds: null },
    });
    expect('duration' in ld).toBe(false);
  });
});
