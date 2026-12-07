import type { PublicSiteSettingsDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { findActiveEditionRow } from "../../../challenges";
import { findChallengeSiteUrl } from "../../data";
import { pickLocalizedValue, type ServedLocales } from "../../domain";

/**
 * What the main site links to (D-61): the active edition, only when the challenge site has an
 * address. `null` otherwise, and the main site shows no link.
 */
export async function findChallengeLink(
  organizationId: string,
  served: ServedLocales,
): Promise<PublicSiteSettingsDto["challenge"]> {
  const [edition, url] = await Promise.all([
    findActiveEditionRow(db, organizationId),
    findChallengeSiteUrl(organizationId),
  ]);
  if (!edition || !url) return null;
  return {
    title:
      pickLocalizedValue(edition.translations, served, (row) => row.title) ??
      String(edition.year),
    year: edition.year,
    url,
  };
}
