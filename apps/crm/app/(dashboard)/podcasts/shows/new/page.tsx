import { PERMISSIONS } from "@ancla/contracts";
import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerPodcastsApiClient } from "@/lib/api/createServerPodcastsApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
// ponytail: shared with the people, pages, blog, sermons and podcasts screens; it moves to `lib` if a seventh needs it.
import { loadSiteLocales } from "../../../website/people/lib/loadSiteLocales";
import { loadPodcastShows } from "../../lib/loadPodcastShows";
import { ShowForm } from "../components/show-form";
import { loadShowHosts } from "../lib/loadShowHosts";

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function NewPodcastShowPage() {
  const access = await getAccess();
  if (!access || !can(access, PERMISSIONS.podcasts.edit)) notFound();

  const api = await createServerApiClient();
  const podcasts = await createServerPodcastsApiClient();
  const [shows, site, hosts] = await Promise.all([
    loadPodcastShows(podcasts),
    loadSiteLocales(api),
    loadShowHosts(api),
  ]);
  return (
    <ShowForm
      existingOrders={shows.map((item) => item.order)}
      hosts={hosts}
      show={null}
      site={site}
    />
  );
}
