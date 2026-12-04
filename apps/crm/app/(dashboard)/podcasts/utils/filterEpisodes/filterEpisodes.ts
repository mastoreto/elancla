import type { PodcastEpisodeListItemDto } from "@ancla/contracts";
import type { EpisodeFilters } from "../../types";
import { episodeEffectiveState } from "../episodeEffectiveState";

export const NO_EPISODE_FILTERS: EpisodeFilters = { search: "", showId: "", status: "all" };

function matchesSearch(episode: PodcastEpisodeListItemDto, query: string): boolean {
  if (query === "") return true;
  const haystack = [episode.title, episode.show.name].filter(Boolean).join(" ").toLowerCase();
  return haystack.includes(query);
}

/** Search (title, show), show and editorial state; all of them must match. */
export function filterEpisodes(
  episodes: readonly PodcastEpisodeListItemDto[],
  filters: EpisodeFilters,
): PodcastEpisodeListItemDto[] {
  const query = filters.search.trim().toLowerCase();
  return episodes.filter(
    (episode) =>
      matchesSearch(episode, query) &&
      (filters.showId === "" || episode.show.id === filters.showId) &&
      (filters.status === "all" || episodeEffectiveState(episode) === filters.status),
  );
}
