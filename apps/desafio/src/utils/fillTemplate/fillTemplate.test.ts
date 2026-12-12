import { expect, test } from 'bun:test';
import { fillTemplate } from './fillTemplate';

test('fills the known names and leaves the unknown ones', () => {
  expect(fillTemplate('{a} de {b} {c}', { a: 1, b: 'dos' })).toBe(
    '1 de dos {c}'
  );
});
