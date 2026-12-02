import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";
// ponytail: shared with the people, pages and blog screens; it moves to `lib` if a fifth needs it.
import { loadSiteLocales } from "../website/people/lib/loadSiteLocales";
import { SermonsListPageContent } from "./components/sermons-list-page-content";
import { loadSermonSeries } from "./lib/loadSermonSeries";

const HTTP_FORBIDDEN = 403;

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function SermonsPage() {
  const sermons = await createServerSermonsApiClient();
  const api = await createServerApiClient();
  const [response, site] = await Promise.all([
    sermons.content.sermons.$get(),
    loadSiteLocales(api),
  ]);

  // Like the proxy, a role without `sermons:view` does not learn the section exists.
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the sermons (${response.status})`);

  const { items } = await response.json();
  const series = await loadSermonSeries(sermons, site.defaultLocale);
  return <SermonsListPageContent sermons={items} series={series} />;
}
