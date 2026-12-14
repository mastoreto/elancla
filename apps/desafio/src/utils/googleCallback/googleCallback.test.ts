import { describe, expect, test } from 'bun:test';
import {
  googleAppReturn,
  googleWebReturn,
  parseGoogleExchange,
  planGoogleCallback,
} from './googleCallback';

describe('parseGoogleExchange', () => {
  test('accepts the two targets, with or without a proof', () => {
    expect(parseGoogleExchange({ target: 'web', handoff: 'h' })).toEqual({
      target: 'web',
      handoff: 'h',
    });
    expect(parseGoogleExchange({ target: 'app', handoff: null })).toEqual({
      target: 'app',
      handoff: null,
    });
  });

  test('refuses anything else', () => {
    expect(parseGoogleExchange(null)).toBeNull();
    expect(parseGoogleExchange('web')).toBeNull();
    expect(parseGoogleExchange({ target: 'tv', handoff: 'h' })).toBeNull();
    expect(parseGoogleExchange({ target: 'web' })).toBeNull();
    expect(parseGoogleExchange({ target: 'web', handoff: '' })).toBeNull();
    expect(parseGoogleExchange({ target: 'web', handoff: 7 })).toBeNull();
  });
});

describe('googleWebReturn', () => {
  test('goes to the settings page of the language', () => {
    expect(googleWebReturn('es', 'ok')).toBe('/configuracion?google=ok');
    expect(googleWebReturn('en', 'error')).toBe(
      '/en/configuracion?google=error'
    );
    expect(googleWebReturn('pt', 'ok')).toBe('/pt/configuracion?google=ok');
  });
});

describe('googleAppReturn', () => {
  test('carries the proof, encoded, or says it was cancelled', () => {
    expect(googleAppReturn('a.b+c/d')).toBe(
      'desafio://cuenta?google=a.b%2Bc%2Fd'
    );
    expect(googleAppReturn(null)).toBe(
      'desafio://cuenta?google_error=cancelled'
    );
  });
});

describe('planGoogleCallback', () => {
  test('a failed exchange returns to the site with an error', () => {
    expect(planGoogleCallback(null, 'pt')).toEqual({
      kind: 'redirect',
      location: '/pt/configuracion?google=error',
    });
  });

  test('the app gets its link, whatever the language of the browser', () => {
    expect(
      planGoogleCallback({ target: 'app', handoff: 'proof' }, 'en')
    ).toEqual({ kind: 'redirect', location: 'desafio://cuenta?google=proof' });
    expect(planGoogleCallback({ target: 'app', handoff: null }, 'es')).toEqual({
      kind: 'redirect',
      location: 'desafio://cuenta?google_error=cancelled',
    });
  });

  test('the web finishes on the server when there is a proof', () => {
    expect(
      planGoogleCallback({ target: 'web', handoff: 'proof' }, 'es')
    ).toEqual({ kind: 'finish', handoff: 'proof' });
  });

  test('a cancelled web sign-in returns with an error', () => {
    expect(planGoogleCallback({ target: 'web', handoff: null }, 'es')).toEqual({
      kind: 'redirect',
      location: '/configuracion?google=error',
    });
  });
});
