import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { AuthorOption } from "../../../types";

/** The people with the devotional-author role (D-61); empty when the role cannot read people. */
export async function loadDevotionalAuthors(api: ServerApiClient): Promise<AuthorOption[]> {
  const response = await api.content.people.$get();
  if (!response.ok) return [];
  const { data } = await response.json();
  return data
    .filter((person) => person.roles.some((role) => role.context === "devotional-author"))
    .map(({ id, name }) => ({ id, name }));
}
