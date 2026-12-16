import { describe, expect, test } from 'bun:test';
import { isDeleteConfirmation } from './isDeleteConfirmation';

describe('isDeleteConfirmation', () => {
  test('accepts the word regardless of case and surrounding spaces', () => {
    expect(isDeleteConfirmation('BORRAR', 'BORRAR')).toBe(true);
    expect(isDeleteConfirmation('  borrar ', 'BORRAR')).toBe(true);
  });

  test('rejects anything else, including partial words', () => {
    expect(isDeleteConfirmation('', 'BORRAR')).toBe(false);
    expect(isDeleteConfirmation('BORRA', 'BORRAR')).toBe(false);
    expect(isDeleteConfirmation('DELETE', 'BORRAR')).toBe(false);
  });

  test('never confirms against an empty word', () => {
    expect(isDeleteConfirmation('', '')).toBe(false);
  });
});
