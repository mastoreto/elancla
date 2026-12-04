import { describe, expect, test } from 'bun:test';
import { getCoverSources } from './getCoverSources';

describe('getCoverSources', () => {
  test('uses the largest variant as src and lists them all in srcset', () => {
    const sources = getCoverSources({
      kind: 'image',
      images: [
        { url: 'https://cdn.test/s.webp', width: 400, height: 400 },
        { url: 'https://cdn.test/l.webp', width: 1200, height: 1200 },
      ],
    });
    expect(sources).toEqual({
      src: 'https://cdn.test/l.webp',
      srcset: 'https://cdn.test/s.webp 400w, https://cdn.test/l.webp 1200w',
      kind: 'image',
    });
  });

  test('passes a platform thumbnail through', () => {
    expect(
      getCoverSources({ kind: 'thumbnail', url: 'https://i.test/t.jpg' })
    ).toEqual({
      src: 'https://i.test/t.jpg',
      srcset: null,
      kind: 'thumbnail',
    });
  });

  test('is null without a cover', () => {
    expect(getCoverSources(null)).toBeNull();
  });
});
