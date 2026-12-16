import { describe, expect, test } from 'bun:test';
import { ChallengeApiError } from '../../api/challengeClient';
import { churchErrorMessage } from './churchErrorMessage';

const messages = {
  notFound: 'not found',
  exists: 'exists',
  changeClosed: 'closed',
  tooMany: 'too many',
  registerNeedsAccount: 'account',
  genericError: 'generic',
};

describe('churchErrorMessage', () => {
  test('maps the API answers to what the person should read', () => {
    expect(churchErrorMessage(new ChallengeApiError(404, null), messages)).toBe(
      'not found'
    );
    expect(churchErrorMessage(new ChallengeApiError(409, null), messages)).toBe(
      'exists'
    );
    expect(
      churchErrorMessage(
        new ChallengeApiError(403, 'church_change_closed'),
        messages
      )
    ).toBe('closed');
    expect(
      churchErrorMessage(
        new ChallengeApiError(403, 'account_required'),
        messages
      )
    ).toBe('account');
    expect(churchErrorMessage(new ChallengeApiError(429, null), messages)).toBe(
      'too many'
    );
  });

  test('anything else is the generic message', () => {
    expect(churchErrorMessage(new ChallengeApiError(500, null), messages)).toBe(
      'generic'
    );
    expect(churchErrorMessage(new Error('offline'), messages)).toBe('generic');
  });
});
