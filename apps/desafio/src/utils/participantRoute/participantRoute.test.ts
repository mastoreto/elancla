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

  test('forwards the two ends of the server-side Google sign-in', () => {
    expect(matchParticipantRoute('POST', 'google/start')).toEqual({
      method: 'POST',
      upstreamPath: '/participants/google/start',
      access: 'create',
      keepsReturnLocale: true,
    });
    expect(matchParticipantRoute('POST', 'google/finish')).toEqual({
      method: 'POST',
      upstreamPath: '/participants/google/finish',
      access: 'create',
      issuesToken: true,
    });
  });

  test('keeps the ID token route, the exchange and the callback out of the table', () => {
    expect(matchParticipantRoute('POST', 'google')).toBeNull();
    expect(matchParticipantRoute('POST', 'google/exchange')).toBeNull();
    expect(matchParticipantRoute('GET', 'google/callback')).toBeNull();
    expect(matchParticipantRoute('GET', 'google/start')).toBeNull();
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

  test('forwards the content routes as read-only calls with the locale', () => {
    expect(matchParticipantRoute('GET', 'content', 'en')).toEqual({
      method: 'GET',
      upstreamPath: '?locale=en',
      access: 'none',
    });
    expect(
      matchParticipantRoute('GET', 'devotionals/volver-a-casa', 'pt')
        ?.upstreamPath
    ).toBe('/devotionals/volver-a-casa?locale=pt');
    expect(matchParticipantRoute('POST', 'content')).toBeNull();
    expect(matchParticipantRoute('PUT', 'devotionals/volver')).toBeNull();
    expect(matchParticipantRoute('DELETE', 'devotionals/volver')).toBeNull();
    expect(matchParticipantRoute('GET', 'devotionals/../me')).toBeNull();
    expect(matchParticipantRoute('GET', 'devotionals/a/b')).toBeNull();
    expect(matchParticipantRoute('GET', 'devotionals/Volver')).toBeNull();
  });

  test('forwards the server-graded quiz routes', () => {
    const attempt = '0197c0de-1234-7abc-8def-0123456789ab';
    expect(matchParticipantRoute('GET', 'quiz/3')).toEqual({
      method: 'GET',
      upstreamPath: '/participants/quiz/3',
      access: 'existing',
    });
    expect(matchParticipantRoute('POST', 'quiz/3/start')).toEqual({
      method: 'POST',
      upstreamPath: '/participants/quiz/3/start',
      access: 'create',
    });
    expect(matchParticipantRoute('POST', `quiz/${attempt}/leave`)).toEqual({
      method: 'POST',
      upstreamPath: `/participants/quiz/${attempt}/leave`,
      access: 'existing',
    });
    expect(matchParticipantRoute('POST', `quiz/${attempt}/submit`)).toEqual({
      method: 'POST',
      upstreamPath: `/participants/quiz/${attempt}/submit`,
      access: 'existing',
    });
    expect(matchParticipantRoute('POST', 'quiz/abc/submit')).toBeNull();
    expect(matchParticipantRoute('POST', `quiz/${attempt}`)).toBeNull();
    expect(matchParticipantRoute('PUT', 'quiz/3/start')).toBeNull();
    expect(matchParticipantRoute('POST', `quiz/${attempt}/start`)).toBeNull();
  });

  test('asks for server grading of the devotional only when the caller does', () => {
    expect(
      matchParticipantRoute('GET', 'devotionals/volver', 'es', {
        serverGrading: true,
      })?.upstreamPath
    ).toBe('/devotionals/volver?locale=es&grading=server');
    expect(
      matchParticipantRoute('GET', 'devotionals/volver', 'es')?.upstreamPath
    ).toBe('/devotionals/volver?locale=es');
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

  test('the table holds exactly the allowed routes, and content is read only', () => {
    const methods = [
      'GET',
      'HEAD',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ];
    const paths = [
      'me',
      'progress',
      'progress/1',
      'preferences',
      'ranking',
      'ranking/2',
      'quiz/3',
      'quiz/3/start',
      'quiz/0197c0de-1234-7abc-8def-0123456789ab/leave',
      'quiz/0197c0de-1234-7abc-8def-0123456789ab/submit',
      'email-code',
      'email-code/verify',
      'push-public-key',
      'push-subscription',
      'reminders',
      'content',
      'devotionals/volver-a-casa',
      // Nothing outside the table: other API areas must stay unreachable with the site key.
      'participants',
      'participants/me',
      'devotionals',
      'devotionals/a/b',
      'challenge',
      'posts',
      'settings',
      'admin',
      '',
    ];
    const allowed = methods
      .flatMap((method) => paths.map((path) => [method, path] as const))
      .filter(([method, path]) => matchParticipantRoute(method, path) !== null)
      .map(([method, path]) => `${method} ${path}`)
      .sort();
    expect(allowed).toEqual(
      [
        'GET me',
        'PATCH me',
        'DELETE me',
        'GET progress',
        'PUT progress/1',
        'PATCH preferences',
        'GET ranking',
        'GET ranking/2',
        'GET quiz/3',
        'POST quiz/3/start',
        'POST quiz/0197c0de-1234-7abc-8def-0123456789ab/leave',
        'POST quiz/0197c0de-1234-7abc-8def-0123456789ab/submit',
        'POST email-code',
        'POST email-code/verify',
        'GET push-public-key',
        'PUT push-subscription',
        'DELETE push-subscription',
        'GET reminders',
        'PUT reminders',
        'GET content',
        'GET devotionals/volver-a-casa',
      ].sort()
    );
  });
});
