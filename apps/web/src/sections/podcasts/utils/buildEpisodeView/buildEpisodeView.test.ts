import { describe, expect, test } from 'bun:test';
import type { PublicPodcastEpisode } from '@ancla/content';
import { buildEpisodeView } from './buildEpisodeView';

const episode: PublicPodcastEpisode = {
  title: 'Gracia sobre gracia',
  description: 'Una charla',
  locale: 'es',
  season: 1,
  number: 2,
  publishedOn: '2026-11-22',
  guests: ['Ana'],
  cover: null,
  videoId: 'abc123',
  durationSeconds: 3725,
  links: [
    { platform: 'spotify', url: 'https://open.spotify.com/episode/x' },
    { platform: 'apple_podcasts', url: 'http://podcasts.apple.com/x' },
  ],
};

describe('buildEpisodeView', () => {
  test('formats date, duration and anchor', () => {
    const view = buildEpisodeView(episode, 'es-UY');
    expect(view.dateLabel).toContain('2026');
    expect(view.durationLabel).toBe('1:02:05');
    expect(view.anchor).toBe('t1e2');
    expect(view.guests).toEqual(['Ana']);
  });

  test('lists YouTube first and drops links that are not https', () => {
    const view = buildEpisodeView(episode, 'es-UY');
    expect(view.links).toEqual([
      { platform: 'youtube', url: 'https://www.youtube.com/watch?v=abc123' },
      { platform: 'spotify', url: 'https://open.spotify.com/episode/x' },
    ]);
  });

  test('falls back to the YouTube still as poster', () => {
    const view = buildEpisodeView(episode, 'es-UY');
    expect(view.poster?.src).toBe(
      'https://i.ytimg.com/vi/abc123/hqdefault.jpg'
    );
  });

  test('an episode without video has no poster nor YouTube link', () => {
    const view = buildEpisodeView({ ...episode, videoId: null }, 'es-UY');
    expect(view.poster).toBeNull();
    expect(view.links.map((link) => link.platform)).toEqual(['spotify']);
  });
});
