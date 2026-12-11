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

  test('refuses other methods and paths', () => {
    expect(matchParticipantRoute('POST', 'me')).toBeNull();
    expect(matchParticipantRoute('PUT', 'progress/abc')).toBeNull();
    expect(matchParticipantRoute('GET', '../devotionals')).toBeNull();
    expect(matchParticipantRoute('GET', 'participants')).toBeNull();
  });
});
