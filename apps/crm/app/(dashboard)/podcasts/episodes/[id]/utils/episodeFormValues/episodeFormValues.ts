import { type PodcastEpisodeTranslation, podcastEpisodeSnapshot } from "@ancla/contracts";
import type { EpisodeFormValues, EpisodeTranslationValues } from "../../types";

function emptyTranslation(): EpisodeTranslationValues {
  return { title: "", description: "" };
}

function fromStored(stored: PodcastEpisodeTranslation): EpisodeTranslationValues {
  return { title: stored.title, description: stored.description ?? "" };
}

function blankForm(locales: readonly string[]): EpisodeFormValues {
  return {
    translations: Object.fromEntries(locales.map((locale) => [locale, emptyTranslation()])),
    season: "",
    number: "",
    publishedOn: "",
    guests: [],
    coverMediaId: "",
  };
}

/** The form state for every language: what the snapshot holds, blank for the rest. */
export function toEpisodeFormValues(
  snapshot: Record<string, unknown> | null,
  locales: readonly string[],
): EpisodeFormValues {
  const parsed = snapshot ? podcastEpisodeSnapshot.safeParse(snapshot) : null;
  if (!parsed?.success) return blankForm(locales);
  const stored = parsed.data;
  return {
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = stored.translations[locale];
        return [locale, translation ? fromStored(translation) : emptyTranslation()];
      }),
    ),
    season: stored.season === undefined ? "" : String(stored.season),
    number: stored.number === undefined ? "" : String(stored.number),
    publishedOn: stored.publishedOn,
    guests: stored.guests,
    coverMediaId: stored.coverMediaId ?? "",
  };
}

function isTranslationBlank(values: EpisodeTranslationValues): boolean {
  return values.title.trim() === "" && values.description.trim() === "";
}

function toTranslationInput(values: EpisodeTranslationValues): Record<string, unknown> {
  const description = values.description.trim();
  return { title: values.title.trim(), ...(description ? { description } : {}) };
}

/** The languages that still have no title (a blank language is not sent). */
export function incompleteEpisodeLocales(
  values: EpisodeFormValues,
  locales: readonly string[],
): string[] {
  return locales.filter((locale) => (values.translations[locale]?.title ?? "").trim() === "");
}

/**
 * The snapshot to send, with exactly the keys the API's strict schema knows. The default language
 * always goes (the API requires it); a blank translation of any other language is left out so it
 * does not fail validation. An empty season or number is left out, not sent as zero.
 */
export function toEpisodeSnapshot(
  values: EpisodeFormValues,
  defaultLocale: string,
): Record<string, unknown> {
  const translations = Object.entries(values.translations)
    .filter(([locale, translation]) => locale === defaultLocale || !isTranslationBlank(translation))
    .map(([locale, translation]) => [locale, toTranslationInput(translation)] as const);
  const season = values.season.trim();
  const number = values.number.trim();
  return {
    translations: Object.fromEntries(translations),
    ...(season ? { season: Number(season) } : {}),
    ...(number ? { number: Number(number) } : {}),
    publishedOn: values.publishedOn,
    guests: values.guests,
    ...(values.coverMediaId ? { coverMediaId: values.coverMediaId } : {}),
  };
}
