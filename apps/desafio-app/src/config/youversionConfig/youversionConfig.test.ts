import { expect, test } from 'bun:test';
import { resolveYouVersionConfig } from './youversionConfig';

test('reads a key and a numeric Bible id', () => {
  expect(resolveYouVersionConfig(' key ', '1')).toEqual({
    appKey: 'key',
    versionId: 1,
  });
});

test('is null when the key or the id is missing or malformed', () => {
  expect(resolveYouVersionConfig(undefined, '1')).toBeNull();
  expect(resolveYouVersionConfig('key', undefined)).toBeNull();
  expect(resolveYouVersionConfig('key', 'rvr')).toBeNull();
  expect(resolveYouVersionConfig('', '1')).toBeNull();
});
