import type { PersonProfileDto } from "@ancla/contracts";
import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { ServerSermonsApiClient } from "@/lib/api/createServerSermonsApiClient";
import { loadSermonSeries } from "../../../lib/loadSermonSeries";
import type { SermonFormOptions } from "../../types";

const PREACHER_CONTEXT = "preacher";

function isPreacher(person: PersonProfileDto): boolean {
  return person.roles.some((role) => role.context === PREACHER_CONTEXT);
}

interface LoadSermonFormOptionsInput {
  api: ServerApiClient;
  sermons: ServerSermonsApiClient;
  defaultLocale: string;
}

/**
 * What the sermon's selects offer. A role that can edit sermons but cannot read one of the lists
 * (people, series) gets that select empty rather than a broken page.
 */
export async function loadSermonFormOptions({
  api,
  sermons,
  defaultLocale,
}: LoadSermonFormOptionsInput): Promise<SermonFormOptions> {
  const people = await api.content.people.$get();
  const series = await loadSermonSeries(sermons, defaultLocale);
  const preachers = people.ok ? (await people.json()).data.filter(isPreacher) : [];
  return { preachers, series };
}
