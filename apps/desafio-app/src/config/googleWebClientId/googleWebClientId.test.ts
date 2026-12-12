import { describe, expect, test } from 'bun:test';
import { resolveGoogleWebClientId } from './googleWebClientId';

describe('resolveGoogleWebClientId', () => {
  test('is null when the client ID is missing or blank', () => {
    expect(resolveGoogleWebClientId(undefined)).toBeNull();
    expect(resolveGoogleWebClientId('   ')).toBeNull();
  });

  test('trims a configured client ID', () => {
    expect(resolveGoogleWebClientId(' abc.apps.googleusercontent.com ')).toBe(
      'abc.apps.googleusercontent.com'
    );
  });
});
