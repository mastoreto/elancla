import { describe, expect, test } from 'bun:test';
import { readYouVersionConfig } from './readYouVersionConfig';

describe('readYouVersionConfig', () => {
  test('reads a key and a numeric Bible id', () => {
    expect(
      readYouVersionConfig({
        PUBLIC_YOUVERSION_APP_KEY: ' abc ',
        PUBLIC_YOUVERSION_BIBLE_ID: '1',
      })
    ).toEqual({ appKey: 'abc', versionId: 1 });
  });

  test('is null when anything is missing or malformed', () => {
    expect(readYouVersionConfig({})).toBeNull();
    expect(
      readYouVersionConfig({ PUBLIC_YOUVERSION_APP_KEY: 'abc' })
    ).toBeNull();
    expect(
      readYouVersionConfig({
        PUBLIC_YOUVERSION_APP_KEY: 'abc',
        PUBLIC_YOUVERSION_BIBLE_ID: 'rvr',
      })
    ).toBeNull();
    expect(
      readYouVersionConfig({
        PUBLIC_YOUVERSION_APP_KEY: '',
        PUBLIC_YOUVERSION_BIBLE_ID: '1',
      })
    ).toBeNull();
  });
});
