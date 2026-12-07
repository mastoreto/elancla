import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { ChallengeSite } from "../../types";

// ponytail: a role with `challenges:view` but without `site:view` cannot read the site settings,
// so it gets the three launch languages and Montevideo instead of the organization's real ones.
const FALLBACK_SITE: ChallengeSite = {
  locales: ["es", "en", "pt"],
  defaultLocale: "es",
  timezone: "America/Montevideo",
};

/** The languages and the time zone of the organization, which drive the editors. */
export async function loadChallengeSite(api: ServerApiClient): Promise<ChallengeSite> {
  const response = await api.site.settings.$get();
  if (!response.ok) return FALLBACK_SITE;
  const { locales, defaultLocale, timezone } = await response.json();
  return { locales, defaultLocale, timezone };
}
