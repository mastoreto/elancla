import { expect, test } from 'bun:test';
import { resolveMediaUrl } from './resolveMediaUrl';

test('prefixes site-relative paths only', () => {
  expect(resolveMediaUrl('/m/a.webp', 'https://x.test')).toBe(
    'https://x.test/m/a.webp'
  );
  expect(resolveMediaUrl('https://cdn.test/a.webp', 'https://x.test')).toBe(
    'https://cdn.test/a.webp'
  );
});
