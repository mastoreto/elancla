import type { PersonProfileDto } from "@ancla/contracts";
import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { HostOption } from "../../types";

const PODCAST_HOST_CONTEXT = "podcast-host";

function isPodcastHost(person: PersonProfileDto): boolean {
  return person.roles.some((role) => role.context === PODCAST_HOST_CONTEXT);
}

/**
 * The people a show can have as hosts: those with the podcast host role. A role that can edit
 * shows but cannot read people gets an empty list rather than a broken page.
 */
export async function loadShowHosts(api: ServerApiClient): Promise<HostOption[]> {
  const response = await api.content.people.$get();
  if (!response.ok) return [];
  const { data } = await response.json();
  return data.filter(isPodcastHost).map(({ id, name }) => ({ id, name }));
}
