import type { PodcastEpisodeListItemDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerPodcastsApiClient } from "@/lib/api/createServerPodcastsApiClient";

const HTTP_FORBIDDEN = 403;

/**
 * The row of the episode in the list: its show and its platform links. There is no endpoint for one
 * episode, so it comes from the list, which carries both for every row.
 */
export async function loadEpisodeListItem(
  podcasts: ServerPodcastsApiClient,
  id: string,
): Promise<PodcastEpisodeListItemDto> {
  const response = await podcasts.content.podcasts.episodes.$get();
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the episode (${response.status})`);
  const { items } = await response.json();
  const episode = items.find((item) => item.id === id);
  if (!episode) notFound();
  return episode;
}
