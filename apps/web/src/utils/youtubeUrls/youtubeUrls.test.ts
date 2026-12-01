import { describe, expect, test } from 'bun:test';
import { embedUrl, watchUrl } from './youtubeUrls';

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
