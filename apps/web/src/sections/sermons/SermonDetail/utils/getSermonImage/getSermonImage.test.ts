import { describe, expect, test } from 'bun:test';
import { getSermonImage } from './getSermonImage';

describe('getSermonImage', () => {
  test('prefers the largest variant of its own cover', () => {
    expect(
      getSermonImage({
        videoId: 'abc',
        cover: {
          kind: 'image',
          images: [
            { url: 'https://cdn.example.org/s.webp', width: 400, height: 225 },
            { url: 'https://cdn.example.org/l.webp', width: 1600, height: 900 },
          ],
        },
      })
    ).toBe('https://cdn.example.org/l.webp');
  });

  test('uses the thumbnail the API sends', () => {
    expect(
      getSermonImage({
        videoId: 'abc',
        cover: {
          kind: 'thumbnail',
          url: 'https://i.ytimg.com/vi/abc/maxres.jpg',
        },
      })
    ).toBe('https://i.ytimg.com/vi/abc/maxres.jpg');
  });

  test('falls back to the YouTube thumbnail without a cover', () => {
    expect(getSermonImage({ videoId: 'abc', cover: null })).toBe(
      'https://i.ytimg.com/vi/abc/hqdefault.jpg'
    );
  });
});
