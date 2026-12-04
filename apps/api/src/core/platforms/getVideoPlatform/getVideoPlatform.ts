import { getApiEnv } from "../../env";
import { buildVideoPlatform } from "../buildVideoPlatform";
import type { VideoPlatform } from "../types";

let current: VideoPlatform | null | undefined;

/**
 * The video platform of the API, built on first use. `null` means there is no `YOUTUBE_API_KEY`
 * (local work): callers must handle it (lookup answers 503 `platform_unavailable`, live answers
 * `{ live: false }`) instead of calling a platform that cannot answer. Under `APP_ENV=test` with
 * no key it is the adapter fed by recorded responses (see `buildVideoPlatform`).
 */
export function getVideoPlatform(): VideoPlatform | null {
  if (current !== undefined) return current;
  const { APP_ENV, YOUTUBE_API_KEY } = getApiEnv();
  current = buildVideoPlatform({
    appEnv: APP_ENV,
    youtubeApiKey: YOUTUBE_API_KEY,
    fetch,
  });
  return current;
}

/**
 * Tests swap the platform for one fed by recorded responses (or `null` for "no key"); `undefined`
 * restores the environment-driven default. Production code never calls this.
 */
export function setVideoPlatformForTests(
  platform: VideoPlatform | null | undefined,
): void {
  current = platform;
}
