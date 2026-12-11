import { apiBaseUrl } from '../../config';
import { createChallengeClient } from '../challengeClient';
import { createSecureTokenStore } from '../tokenStore';

/** The app's single client: the BFF of the challenge site with the token in the secure store. */
export const challengeApi = createChallengeClient({
  baseUrl: apiBaseUrl,
  tokenStore: createSecureTokenStore(),
});
