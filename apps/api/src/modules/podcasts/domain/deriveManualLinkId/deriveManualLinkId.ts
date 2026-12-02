import type { ManualEpisodePlatform } from "@ancla/contracts";

/** Query parameter of an Apple Podcasts link that names the episode inside its show. */
const APPLE_EPISODE_PARAM = "i";

/**
 * The platform's own identifier of a manual link, taken from its URL: the episode id of a Spotify
 * link (`/episode/<id>`) and, for Apple Podcasts, the episode (`?i=`) or else the show
 * (`/id<number>`). `null` when the URL names nothing. The contracts already checked the host.
 */
export function deriveManualLinkId(
  platform: ManualEpisodePlatform,
  link: string,
): string | null {
  const url = URL.parse(link);
  if (!url) return null;
  const lastSegment = url.pathname.split("/").filter(Boolean).at(-1) ?? null;
  if (platform === "apple_podcasts") {
    return url.searchParams.get(APPLE_EPISODE_PARAM) || lastSegment;
  }
  return lastSegment;
}
