import { ChallengeApiError } from '../../api/challengeClient';

/** The texts a church action can fail with. */
export interface ChurchErrorMessages {
  notFound: string;
  exists: string;
  changeClosed: string;
  tooMany: string;
  registerNeedsAccount: string;
  genericError: string;
}

const NOT_FOUND = 404;
const CONFLICT = 409;
const TOO_MANY = 429;

/** What to tell the person when joining or registering a church fails. */
export function churchErrorMessage(
  error: unknown,
  messages: ChurchErrorMessages
): string {
  if (!(error instanceof ChallengeApiError)) return messages.genericError;
  if (error.code === 'account_required') return messages.registerNeedsAccount;
  if (error.code === 'church_change_closed') return messages.changeClosed;
  if (error.status === NOT_FOUND) return messages.notFound;
  if (error.status === CONFLICT) return messages.exists;
  if (error.status === TOO_MANY) return messages.tooMany;
  return messages.genericError;
}
