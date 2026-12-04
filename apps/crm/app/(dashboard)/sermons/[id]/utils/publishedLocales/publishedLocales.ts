import type { EditorialStatusDto } from "@ancla/contracts";

/** The languages the live revision already published: their slugs are part of the URL. */
export function publishedLocalesOf(status: Pick<EditorialStatusDto, "live">): string[] {
  const translations = status.live?.snapshot.translations;
  return typeof translations === "object" && translations !== null ? Object.keys(translations) : [];
}
