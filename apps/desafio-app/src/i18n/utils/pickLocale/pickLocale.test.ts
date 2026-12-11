import { describe, expect, test } from 'bun:test';

import { pickLocale } from './pickLocale';

describe('pickLocale', () => {
  test('keeps a supported language and drops the region', () => {
    expect(pickLocale('pt-BR')).toBe('pt');
    expect(pickLocale('en_US')).toBe('en');
    expect(pickLocale('ES')).toBe('es');
  });

  test('falls back to Spanish', () => {
    expect(pickLocale('fr-FR')).toBe('es');
    expect(pickLocale(undefined)).toBe('es');
    expect(pickLocale('')).toBe('es');
  });
});
