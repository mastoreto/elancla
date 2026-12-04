import type { ServerApiClient } from "@/lib/api/createInProcessApiClient";
import type { AnnouncementSite } from "../../types";

// ponytail: a role with `announcements:view` but without `site:view` cannot read the site settings,
// so it gets the three launch languages and UTC instead of the organization's real ones.
const FALLBACK_SITE: AnnouncementSite = {
  locales: ["es", "en", "pt"],
  defaultLocale: "es",
  timezone: "UTC",
};

/** The languages and the time zone of the organization, which drive the editor and the list. */
export async function loadAnnouncementSite(api: ServerApiClient): Promise<AnnouncementSite> {
  const response = await api.site.settings.$get();
  if (!response.ok) return FALLBACK_SITE;
  const { locales, defaultLocale, timezone } = await response.json();
  return { locales, defaultLocale, timezone };
}
