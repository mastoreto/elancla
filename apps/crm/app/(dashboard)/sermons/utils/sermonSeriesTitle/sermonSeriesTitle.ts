import type { SermonSeriesDto } from "@ancla/contracts";

const UNTITLED_SERIES = "Sin título";

/** The title in the default language, else the first one the series has. */
export function sermonSeriesTitle(
  series: Pick<SermonSeriesDto, "translations">,
  defaultLocale: string,
): string {
  const translations = series.translations;
  return (translations[defaultLocale] ?? Object.values(translations)[0])?.title ?? UNTITLED_SERIES;
}
