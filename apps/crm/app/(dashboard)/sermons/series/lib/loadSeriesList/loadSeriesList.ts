import type { SermonSeriesDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";

const HTTP_FORBIDDEN = 403;

/** The series, in the API's order. A role that cannot read them does not learn the page exists. */
export async function loadSeriesList(client: ServerSermonsApiClient): Promise<SermonSeriesDto[]> {
  const response = await client.content["sermon-series"].$get();
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the series (${response.status})`);
  return (await response.json()).items;
}
