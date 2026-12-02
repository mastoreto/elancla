import type { PodcastShowDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerPodcastsApiClient } from "@/lib/api/createServerPodcastsApiClient";

const HTTP_FORBIDDEN = 403;

/** The shows, in the API's order. A role that cannot read them does not learn the page exists. */
export async function loadPodcastShows(client: ServerPodcastsApiClient): Promise<PodcastShowDto[]> {
  const response = await client.content.podcasts.shows.$get();
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the podcast shows (${response.status})`);
  return (await response.json()).items;
}
