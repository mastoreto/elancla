import { describe, expect, test } from 'bun:test';
import { matchParticipantRoute } from './participantRoute';

describe('matchParticipantRoute', () => {
  test('maps the allowed routes to the public API', () => {
    expect(matchParticipantRoute('PUT', 'progress/12')).toEqual({
      method: 'PUT',
      upstreamPath: '/participants/progress/12',
      access: 'create',
    });
    expect(matchParticipantRoute('GET', 'push-public-key')?.upstreamPath).toBe(
      '/push-public-key'
    );
    expect(
      matchParticipantRoute('POST', 'email-code/verify')?.issuesToken
    ).toBe(true);
    expect(matchParticipantRoute('DELETE', 'me')?.clearsToken).toBe(true);
  });

  test('forwards the ranking, with the week in the path', () => {
    expect(matchParticipantRoute('GET', 'ranking')).toEqual({
      method: 'GET',
      upstreamPath: '/ranking',
      access: 'optional',
    });
    expect(matchParticipantRoute('GET', 'ranking/3')?.upstreamPath).toBe(
      '/ranking?week=3'
    );
  });

  test('forwards the preferences as a write that needs a participant', () => {
    expect(matchParticipantRoute('PATCH', 'preferences')).toEqual({
      method: 'PATCH',
      upstreamPath: '/participants/preferences',
      access: 'create',
    });
  });

  test('refuses other methods and paths', () => {
    expect(matchParticipantRoute('POST', 'me')).toBeNull();
    expect(matchParticipantRoute('PUT', 'progress/abc')).toBeNull();
    expect(matchParticipantRoute('GET', '../devotionals')).toBeNull();
    expect(matchParticipantRoute('GET', 'participants')).toBeNull();
    expect(matchParticipantRoute('GET', 'ranking/abc')).toBeNull();
    expect(matchParticipantRoute('GET', 'ranking/3?week=9')).toBeNull();
    expect(matchParticipantRoute('POST', 'ranking')).toBeNull();
    expect(matchParticipantRoute('PUT', 'preferences')).toBeNull();
  });
});
