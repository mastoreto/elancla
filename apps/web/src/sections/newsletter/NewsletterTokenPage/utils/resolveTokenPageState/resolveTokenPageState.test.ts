import { describe, expect, test } from 'bun:test';
import { resolveTokenPageState } from './resolveTokenPageState';

describe('resolveTokenPageState', () => {
  test('a token with no answer asks for the click', () => {
    expect(resolveTokenPageState({ token: 'abc', estado: null })).toBe(
      'pending'
    );
  });

  test('the answer of the endpoint decides the page', () => {
    expect(resolveTokenPageState({ token: null, estado: 'ok' })).toBe('ok');
    expect(resolveTokenPageState({ token: null, estado: 'invalido' })).toBe(
      'invalid'
    );
    expect(resolveTokenPageState({ token: 'abc', estado: 'error' })).toBe(
      'error'
    );
  });

  test('no token and no answer is an invalid link', () => {
    expect(resolveTokenPageState({ token: null, estado: null })).toBe(
      'invalid'
    );
    expect(resolveTokenPageState({ token: '', estado: null })).toBe('invalid');
  });

  test('an error with no token has nothing to retry with', () => {
    expect(resolveTokenPageState({ token: null, estado: 'error' })).toBe(
      'invalid'
    );
  });

  test('an unknown answer is ignored', () => {
    expect(resolveTokenPageState({ token: 'abc', estado: 'x' })).toBe(
      'pending'
    );
  });
});
