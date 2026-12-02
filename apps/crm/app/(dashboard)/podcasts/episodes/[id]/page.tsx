import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerPodcastsApiClient } from "@/lib/api/createServerPodcastsApiClient";
// ponytail: shared with the people, pages, blog, sermons and podcasts screens; it moves to `lib` if a seventh needs it.
import { loadSiteLocales } from "../../../website/people/lib/loadSiteLocales";
import { EpisodeForm } from "./components/episode-form";
import { loadEpisodeListItem } from "./lib/loadEpisodeListItem";
import { loadEpisodeStatus } from "./lib/loadEpisodeStatus";

interface EditEpisodeProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditEpisodePage({ params }: EditEpisodeProps) {
  const { id } = await params;
  const api = await createServerApiClient();
  const podcasts = await createServerPodcastsApiClient();
  const [status, site, episode] = await Promise.all([
    loadEpisodeStatus(api, id),
    loadSiteLocales(api),
    loadEpisodeListItem(podcasts, id),
  ]);
  return <EpisodeForm episode={episode} site={site} status={status} />;
}
