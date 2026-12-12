import { describe, expect, test } from 'bun:test';
import { pluralize } from './pluralize';

const forms = { one: '{count} día', other: '{count} días' };

describe('pluralize', () => {
  test('uses the singular for one and the plural otherwise', () => {
    expect(pluralize('es', 1, forms)).toBe('{count} día');
    expect(pluralize('es', 2, forms)).toBe('{count} días');
    expect(pluralize('en', 0, forms)).toBe('{count} días');
  });

  test('Portuguese counts zero as singular', () => {
    expect(pluralize('pt', 0, forms)).toBe('{count} día');
  });
});
