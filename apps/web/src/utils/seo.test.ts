import { describe, expect, test } from 'bun:test';
import { SITE_FALLBACK } from '@ancla/content';
import {
  buildBreadcrumbsLd,
  buildPodcastEpisodeLd,
  buildPodcastSeriesLd,
  buildVideoLd,
} from './seo';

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

describe('buildPodcastEpisodeLd', () => {
  const episode = {
    name: 'Gracia',
    url: 'https://iglesia.example.org/podcasts/voces#t1e2',
    publishedOn: '2026-11-22',
    site: base.site,
    language: 'es-UY',
  };

  test('describes the episode with its season and number', () => {
    const ld = buildPodcastEpisodeLd({
      ...episode,
      season: 1,
      number: 2,
      duration: 'PT42M',
      guests: ['Ana'],
      playUrls: ['https://open.spotify.com/episode/x'],
    });
    expect(ld['@type']).toBe('PodcastEpisode');
    expect(ld.episodeNumber).toBe(2);
    expect(ld.partOfSeason).toEqual({
      '@type': 'PodcastSeason',
      seasonNumber: 1,
    });
    expect(ld.actor).toEqual([{ '@type': 'Person', name: 'Ana' }]);
    expect(ld.sameAs).toEqual(['https://open.spotify.com/episode/x']);
  });

  test('leaves out what is unknown', () => {
    const ld = buildPodcastEpisodeLd(episode);
    for (const key of [
      'episodeNumber',
      'partOfSeason',
      'timeRequired',
      'actor',
    ]) {
      expect(key in ld).toBe(false);
    }
  });
});

describe('buildPodcastSeriesLd', () => {
  test('nests the episodes and points at the organization', () => {
    const ld = buildPodcastSeriesLd({
      name: 'Voces',
      description: 'Conversaciones',
      url: '/podcasts/voces',
      hosts: ['Marta'],
      episodes: [
        buildPodcastEpisodeLd({
          name: 'Gracia',
          url: '/podcasts/voces#e1',
          publishedOn: '2026-11-22',
          site: base.site,
        }),
      ],
      site: base.site,
    });
    expect(ld['@type']).toBe('PodcastSeries');
    expect(ld.url).toBe('https://iglesia.example.org/podcasts/voces');
    expect(ld.episode).toHaveLength(1);
    expect(ld.publisher).toEqual({
      '@id': 'https://iglesia.example.org#organization',
    });
    expect(() => JSON.parse(JSON.stringify(ld))).not.toThrow();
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
