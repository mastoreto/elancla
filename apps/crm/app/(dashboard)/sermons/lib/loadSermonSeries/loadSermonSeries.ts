import type { ServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";
import type { SermonSeriesOption } from "../../types";
import { sermonSeriesTitle } from "../../utils/sermonSeriesTitle";

/**
 * The series the selects offer. A role that cannot read them gets an empty list rather than a
 * broken page.
 */
export async function loadSermonSeries(
  client: ServerSermonsApiClient,
  defaultLocale: string,
): Promise<SermonSeriesOption[]> {
  const response = await client.content["sermon-series"].$get();
  if (!response.ok) return [];
  const { items } = await response.json();
  return items.map((series) => ({
    id: series.id,
    title: sermonSeriesTitle(series, defaultLocale),
  }));
}
