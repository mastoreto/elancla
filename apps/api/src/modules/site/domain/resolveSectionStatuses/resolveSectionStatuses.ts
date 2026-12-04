import {
  SITE_SECTION_KEYS,
  type SiteSectionKey,
  type SiteSectionStatus,
  siteSectionStatus,
} from "@ancla/contracts";

/**
 * Sections that start switched off: they need something done first (the newsletter needs the
 * privacy policy published), so a church that never configured them does not expose them.
 */
const INITIAL_STATUS: Partial<Record<SiteSectionKey, SiteSectionStatus>> = {
  newsletter: "outOfService",
};

/** What a section is while nobody configured it. */
export function initialSectionStatus(key: SiteSectionKey): SiteSectionStatus {
  return INITIAL_STATUS[key] ?? "active";
}

/**
 * The stored JSON as a complete map: every known key is present (missing ones take their initial
 * status, `active` unless said otherwise) and
 * unknown keys or values are dropped, so an old or hand-edited row can never leak junk.
 */
export function resolveSectionStatuses(
  stored: unknown,
): Record<SiteSectionKey, SiteSectionStatus> {
  const source =
    typeof stored === "object" && stored !== null && !Array.isArray(stored)
      ? (stored as Record<string, unknown>)
      : {};
  return Object.fromEntries(
    SITE_SECTION_KEYS.map((key) => {
      const parsed = siteSectionStatus.safeParse(source[key]);
      return [key, parsed.success ? parsed.data : initialSectionStatus(key)];
    }),
  ) as Record<SiteSectionKey, SiteSectionStatus>;
}
