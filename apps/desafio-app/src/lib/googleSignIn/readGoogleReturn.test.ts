import { expect, test } from 'bun:test';
import { readGoogleReturn } from './readGoogleReturn';

test('the handoff comes in the google parameter', () => {
  expect(readGoogleReturn('desafio://cuenta?google=a.b.c')).toEqual({
    status: 'ok',
    handoff: 'a.b.c',
  });
});

test('an error or a bare link is a cancel', () => {
  expect(
    readGoogleReturn('desafio://cuenta?google_error=cancelled').status
  ).toBe('cancelled');
  expect(readGoogleReturn('desafio://cuenta').status).toBe('cancelled');
});
