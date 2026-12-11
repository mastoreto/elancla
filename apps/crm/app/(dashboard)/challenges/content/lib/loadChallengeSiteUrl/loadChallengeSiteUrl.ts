import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";

/** The public address of the challenge site; null when it is not set or the role cannot read it. */
export async function loadChallengeSiteUrl(api: ServerApiClient): Promise<string | null> {
  const response = await api.sites.$get();
  if (!response.ok) return null;
  const sites = await response.json();
  return sites.find((site) => site.kind === "challenge")?.url ?? null;
}
