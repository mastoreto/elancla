import { expect, test } from 'bun:test';
import { wrapTitle } from './wrapTitle';

test('frees glued words and keeps the last two together', () => {
  expect(wrapTitle('Del vacío a la abundancia de Su Gracia')).toBe(
    'Del vacío a la abundancia de Su Gracia'
  );
  expect(wrapTitle('Volver al futuro')).toBe('Volver al futuro');
  expect(wrapTitle('Hijos')).toBe('Hijos');
});
