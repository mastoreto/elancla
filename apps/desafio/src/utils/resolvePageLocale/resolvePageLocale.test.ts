import { describe, expect, test } from 'bun:test';
import { resolvePageLocale } from './resolvePageLocale';

describe('resolvePageLocale', () => {
  test('no prefix is Spanish, en and pt are themselves', () => {
    expect(resolvePageLocale(undefined)).toBe('es');
    expect(resolvePageLocale('en')).toBe('en');
    expect(resolvePageLocale('pt')).toBe('pt');
  });

  test('the default as a prefix or anything else is a 404', () => {
    expect(resolvePageLocale('es')).toBeNull();
    expect(resolvePageLocale('fr')).toBeNull();
    expect(resolvePageLocale('en/x')).toBeNull();
  });
});
