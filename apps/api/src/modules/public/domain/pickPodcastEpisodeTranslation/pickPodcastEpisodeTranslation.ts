import type {
  PodcastEpisodeSnapshot,
  PodcastEpisodeTranslation,
} from "@ancla/contracts";

export interface PickedPodcastEpisodeTranslation {
  locale: string;
  translation: PodcastEpisodeTranslation;
}

/** The requested language, or the default one when the episode lacks it; `null` if it has neither. */
export function pickPodcastEpisodeTranslation(
  snapshot: Pick<PodcastEpisodeSnapshot, "translations">,
  { locale, defaultLocale }: { locale: string; defaultLocale: string },
): PickedPodcastEpisodeTranslation | null {
  for (const candidate of [locale, defaultLocale]) {
    const translation = snapshot.translations[candidate];
    if (translation) return { locale: candidate, translation };
  }
  return null;
}
