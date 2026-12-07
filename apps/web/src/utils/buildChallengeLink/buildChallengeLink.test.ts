import { describe, expect, test } from 'bun:test';
import { buildChallengeLink } from './buildChallengeLink';

const challenge = {
  title: 'Efesios',
  year: 2026,
  url: 'https://desafio.elancla.uy',
};

describe('buildChallengeLink', () => {
  test('keeps the default language unprefixed and prefixes the others', () => {
    expect(buildChallengeLink(challenge, 'es')).toBe(
      'https://desafio.elancla.uy/'
    );
    expect(buildChallengeLink(challenge, 'pt')).toBe(
      'https://desafio.elancla.uy/pt/'
    );
  });

  test('ignores a path or trailing slash in the configured address', () => {
    expect(
      buildChallengeLink(
        { ...challenge, url: 'https://desafio.elancla.uy/x/' },
        'en'
      )
    ).toBe('https://desafio.elancla.uy/en/');
  });
});
