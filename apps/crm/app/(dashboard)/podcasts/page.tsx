import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerPodcastsApiClient } from "@/lib/api/createServerPodcastsApiClient";
// ponytail: shared with the people, pages, blog, sermons and podcasts screens; it moves to `lib` if a seventh needs it.
import { loadSiteLocales } from "../website/people/lib/loadSiteLocales";
import { PodcastsListPageContent } from "./components/podcasts-list-page-content";
import { loadPodcastShows } from "./lib/loadPodcastShows";

const HTTP_FORBIDDEN = 403;

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function PodcastsPage() {
  const podcasts = await createServerPodcastsApiClient();
  const api = await createServerApiClient();
  const [response, shows, site] = await Promise.all([
    podcasts.content.podcasts.episodes.$get(),
    loadPodcastShows(podcasts),
    loadSiteLocales(api),
  ]);

  // Like the proxy, a role without `podcasts:view` does not learn the section exists.
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the episodes (${response.status})`);

  const { items } = await response.json();
  return (
    <PodcastsListPageContent defaultLocale={site.defaultLocale} episodes={items} shows={shows} />
  );
}
