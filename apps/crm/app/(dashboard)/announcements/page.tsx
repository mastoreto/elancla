import { notFound } from "next/navigation";
import { createServerAnnouncementsApiClient } from "@/lib/api/createServerAnnouncementsApiClient";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { AnnouncementsListPageContent } from "./components/announcements-list-page-content";
import { loadAnnouncementSite } from "./lib/loadAnnouncementSite";

const HTTP_FORBIDDEN = 403;

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function AnnouncementsPage() {
  const announcements = await createServerAnnouncementsApiClient();
  const api = await createServerApiClient();
  const [response, site] = await Promise.all([
    announcements.content.announcements.$get(),
    loadAnnouncementSite(api),
  ]);

  // Like the proxy, a role without `announcements:view` does not learn the section exists.
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the announcements (${response.status})`);

  const { items } = await response.json();
  return <AnnouncementsListPageContent announcements={items} timezone={site.timezone} />;
}
