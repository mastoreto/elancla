import { describe, expect, test } from 'bun:test';
import { embedUrl, thumbnailUrl, watchUrl } from './youtubeUrls';

describe('thumbnailUrl', () => {
  test('points at the YouTube image host', () => {
    expect(thumbnailUrl('abc123')).toBe(
      'https://i.ytimg.com/vi/abc123/hqdefault.jpg'
    );
  });
});

describe('youtubeUrls', () => {
  test('watchUrl points at the YouTube page', () => {
    expect(watchUrl('abc123')).toBe('https://www.youtube.com/watch?v=abc123');
  });

  test('embedUrl uses the no-cookie domain', () => {
    expect(embedUrl('abc123')).toBe(
      'https://www.youtube-nocookie.com/embed/abc123?rel=0'
    );
  });

  test('embedUrl can autoplay', () => {
    expect(embedUrl('abc123', true)).toBe(
      'https://www.youtube-nocookie.com/embed/abc123?rel=0&autoplay=1'
    );
  });
});
