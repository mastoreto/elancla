import { expect, test } from 'bun:test';
import { fillTemplate } from './fillTemplate';

test('fills known placeholders and keeps the rest', () => {
  expect(fillTemplate('{read} de {total} {x}', { read: 2, total: 40 })).toBe(
    '2 de 40 {x}'
  );
});
