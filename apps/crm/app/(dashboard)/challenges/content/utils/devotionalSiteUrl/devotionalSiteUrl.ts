import type { ChallengeDevotionalListItemDto, ChallengeEditionStatus } from "@ancla/contracts";

interface SiteUrlContext {
  /** Address of the challenge site; null when it is not set or the role cannot read it. */
  siteUrl: string | null;
  editionStatus: ChallengeEditionStatus;
  now: Date;
}

/**
 * Where the devotional is on the challenge site, or null while it is not there: it has to be
 * published, released and of the edition the site is showing (the active one).
 */
export function devotionalSiteUrl(
  { live, slug, releaseAt }: Pick<ChallengeDevotionalListItemDto, "live" | "slug" | "releaseAt">,
  { siteUrl, editionStatus, now }: SiteUrlContext,
): string | null {
  if (siteUrl === null || slug === null || releaseAt === null) return null;
  if (live?.state !== "published" || editionStatus !== "live") return null;
  if (new Date(releaseAt) > now) return null;
  return `${siteUrl.replace(/\/+$/, "")}/devocionales/${slug}`;
}
