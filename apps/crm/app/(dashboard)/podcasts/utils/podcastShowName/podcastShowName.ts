import type { PodcastShowDto } from "@ancla/contracts";

const UNNAMED_SHOW = "Sin nombre";

/** The name in the default language, else the first one the show has. */
export function podcastShowName(
  show: Pick<PodcastShowDto, "translations">,
  defaultLocale: string,
): string {
  const translations = show.translations;
  return (translations[defaultLocale] ?? Object.values(translations)[0])?.name ?? UNNAMED_SHOW;
}
