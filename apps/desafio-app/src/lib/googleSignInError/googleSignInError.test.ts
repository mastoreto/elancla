import { expect, test } from 'bun:test';
import { GoogleSignInError, googleSignInFailure } from './googleSignInError';

test('code 10 is a configuration problem, not something to retry', () => {
  expect(googleSignInFailure('10')).toBe('config');
  expect(new GoogleSignInError('10').failure).toBe('config');
});

test('network, Play services and unknown codes', () => {
  expect(googleSignInFailure('7')).toBe('network');
  expect(googleSignInFailure('PLAY_SERVICES_NOT_AVAILABLE')).toBe(
    'playServices'
  );
  expect(googleSignInFailure('12500')).toBe('unknown');
  expect(googleSignInFailure(null)).toBe('unknown');
});
