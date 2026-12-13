import { describe, expect, test } from 'bun:test';
import { DEFAULT_API_BASE_URL, resolveApiBaseUrl } from './apiBaseUrl';

describe('resolveApiBaseUrl', () => {
  test('uses the production site by default', () => {
    expect(resolveApiBaseUrl(undefined)).toBe(DEFAULT_API_BASE_URL);
    expect(resolveApiBaseUrl('  ')).toBe(DEFAULT_API_BASE_URL);
  });

  test('accepts a development override without trailing slashes', () => {
    expect(resolveApiBaseUrl('http://192.168.1.20:4322/')).toBe(
      'http://192.168.1.20:4322'
    );
  });
});
