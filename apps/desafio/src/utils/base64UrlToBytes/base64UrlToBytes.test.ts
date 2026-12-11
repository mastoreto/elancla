import { describe, expect, test } from 'bun:test';
import { base64UrlToBytes } from './base64UrlToBytes';

describe('base64UrlToBytes', () => {
  test('decodes base64url without padding', () => {
    expect([...base64UrlToBytes('-_8')]).toEqual([251, 255]);
    expect([...base64UrlToBytes('AQID')]).toEqual([1, 2, 3]);
  });
});
