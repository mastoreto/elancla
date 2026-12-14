import { PERMISSIONS, type SiteDto } from "@ancla/contracts";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { can } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { ChallengeSettingsPageContent } from "./components/challenge-settings-page-content";

/** The challenge's site, or `null` when the caller may not read the sites. */
async function loadChallengeSiteAddress(): Promise<SiteDto | null> {
  const access = await getAccess();
  if (!access || !can(access, PERMISSIONS.siteKeys.view)) return null;
  const api = await createServerApiClient();
  const response = await api.sites.$get();
  if (!response.ok) return null;
  const sites: SiteDto[] = await response.json();
  return sites.find((item) => item.kind === "challenge") ?? null;
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function ChallengeSettingsPage() {
  return <ChallengeSettingsPageContent site={await loadChallengeSiteAddress()} />;
}
