import { PERMISSIONS } from "@ancla/contracts";
import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
// ponytail: shared with the people, pages, blog and sermons screens; it moves to `lib` if a sixth needs it.
import { loadSiteLocales } from "../../../website/people/lib/loadSiteLocales";
import { SeriesForm } from "../components/series-form";
import { loadSeriesList } from "../lib/loadSeriesList";

interface EditSermonSeriesProps {
  params: Promise<{ id: string }>;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function EditSermonSeriesPage({ params }: EditSermonSeriesProps) {
  const { id } = await params;
  const access = await getAccess();
  if (!access || !can(access, PERMISSIONS.sermons.edit)) notFound();

  const api = await createServerApiClient();
  const sermons = await createServerSermonsApiClient();
  // The API has no read-one route: the list is small and already carries the computed fields.
  const [list, site] = await Promise.all([loadSeriesList(sermons), loadSiteLocales(api)]);
  const series = list.find((item) => item.id === id);
  if (!series) notFound();
  return <SeriesForm existingOrders={[]} key={series.version} series={series} site={site} />;
}
