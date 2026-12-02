import type { EditorialStateDto, PodcastEpisodeListItemDto } from "@ancla/contracts";

/** The state the list shows: the version in progress, else the one on the site, else a draft. */
export function episodeEffectiveState(
  episode: Pick<PodcastEpisodeListItemDto, "live" | "working">,
): EditorialStateDto {
  return episode.working?.state ?? episode.live?.state ?? "draft";
}
