import type { ChallengeEditionDto } from "@ancla/contracts";

/** "2026 · Efesios": the year and the title in the default language. */
export function editionTitle(edition: ChallengeEditionDto, defaultLocale: string): string {
  const title = edition.translations[defaultLocale]?.title;
  return title ? `${edition.year} · ${title}` : String(edition.year);
}
