import {
  createYoutubePlatform,
  type FetchLike,
} from "../createYoutubePlatform";
import {
  createRecordedYoutubeFetch,
  RECORDED_YOUTUBE_API_KEY,
} from "../recordedYoutubeFetch";
import type { VideoPlatform } from "../types";

export interface BuildVideoPlatformConfig {
  appEnv: string;
  youtubeApiKey: string;
  fetch: FetchLike;
}

/** The only `APP_ENV` that may be served recorded responses. */
const RECORDED_APP_ENV = "test";

/**
 * With a key: the real adapter. Without one: `null` (callers answer 503 / "not live"), except
 * under `APP_ENV=test`, where the CRM e2e runs `next start` with no key and no network and gets
 * the adapter fed by the recorded responses instead. Never recorded outside `APP_ENV=test`.
 */
export function buildVideoPlatform({
  appEnv,
  youtubeApiKey,
  fetch,
}: BuildVideoPlatformConfig): VideoPlatform | null {
  if (youtubeApiKey) {
    return createYoutubePlatform({ apiKey: youtubeApiKey, fetch });
  }
  if (appEnv !== RECORDED_APP_ENV) return null;
  return createYoutubePlatform({
    apiKey: RECORDED_YOUTUBE_API_KEY,
    fetch: createRecordedYoutubeFetch(),
  });
}
