import { expect, test } from 'bun:test';
import { appMessages } from './index';

function keysOf(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) return [prefix];
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keysOf(child, prefix ? `${prefix}.${key}` : key)
  );
}

test('es, en and pt have exactly the same keys', () => {
  const spanish = keysOf(appMessages.es).sort();
  expect(keysOf(appMessages.en).sort()).toEqual(spanish);
  expect(keysOf(appMessages.pt).sort()).toEqual(spanish);
});
