import { describe, expect, test } from 'bun:test';
import { devotionalPath, localizePath } from './localizePath';

describe('localizePath', () => {
  test('the default language has no prefix', () => {
    expect(localizePath('/', 'es')).toBe('/');
    expect(devotionalPath('gracia', 'es')).toBe('/devocionales/gracia');
  });

  test('the others are prefixed', () => {
    expect(localizePath('/', 'en')).toBe('/en');
    expect(devotionalPath('grace', 'pt')).toBe('/pt/devocionales/grace');
  });
});
