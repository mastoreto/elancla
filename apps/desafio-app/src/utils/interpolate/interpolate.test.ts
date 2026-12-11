import { expect, test } from 'bun:test';
import { interpolate } from './interpolate';

test('fills known placeholders and keeps unknown ones', () => {
  expect(interpolate('{read} de {total} {x}', { read: 2, total: 9 })).toBe(
    '2 de 9 {x}'
  );
});
