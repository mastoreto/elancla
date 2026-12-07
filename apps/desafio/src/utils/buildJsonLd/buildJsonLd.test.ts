import { describe, expect, test } from 'bun:test';
import { emptyChallenge } from '@ancla/content';
import { buildHomeJsonLd } from './buildJsonLd';

describe('buildHomeJsonLd', () => {
  test('lists only the devotionals with a page', () => {
    const challenge = {
      ...emptyChallenge('es'),
      devotionals: [
        { slug: 'gracia', title: 'Gracia' },
        { slug: null, title: 'Mañana' },
      ],
    } as never;
    const ld = buildHomeJsonLd(
      challenge,
      (path) => `https://d.example${path}`,
      (slug) => `/devocionales/${slug}`
    );
    expect(ld.itemListElement).toEqual([
      {
        '@type': 'ListItem',
        position: 1,
        url: 'https://d.example/devocionales/gracia',
        name: 'Gracia',
      },
    ]);
  });
});
