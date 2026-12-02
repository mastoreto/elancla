import type { CreateEpisodeBody, PlatformLookupDto } from "@ancla/contracts";

interface EpisodeCreationInput {
  showId: string;
  /** What is typed in the video field; empty means an episode without YouTube. */
  videoInput: string;
  /** What the platform said about `videoInput`, once looked up. */
  preview: Pick<PlatformLookupDto, "alreadyLinked"> | null;
}

/** The body to send: the show and, if something was pasted, the video as typed. */
export function toCreateEpisodeBody(showId: string, videoInput: string): CreateEpisodeBody {
  const video = videoInput.trim();
  return video === "" ? { showId } : { showId, video };
}

/**
 * An episode needs a show. A pasted video must have been looked up first and must be free: the
 * API checks it again, but the button should not offer what is known to fail.
 */
export function canCreateEpisode({ showId, videoInput, preview }: EpisodeCreationInput): boolean {
  if (showId === "") return false;
  if (videoInput.trim() === "") return true;
  return preview !== null && !preview.alreadyLinked;
}
