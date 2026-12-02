import type { ManualEpisodePlatform } from "@ancla/contracts";

/** What one language of an episode looks like while it is being edited. */
export interface EpisodeTranslationValues {
  title: string;
  /** Plain text, not rich text. */
  description: string;
}

export interface EpisodeFormValues {
  /** Editing state by locale. */
  translations: Record<string, EpisodeTranslationValues>;
  /** Kept as typed; empty means no season. */
  season: string;
  /** Kept as typed; empty means no number. */
  number: string;
  /** `YYYY-MM-DD`. */
  publishedOn: string;
  guests: string[];
  /** Own cover (a content image); empty keeps the thumbnail of the platform. */
  coverMediaId: string;
}

export type EpisodeTranslationField = "title" | "description";

export type EpisodeGeneralField = "season" | "number" | "publishedOn" | "guests" | "cover";

export interface EpisodeFormErrors {
  translations: Record<string, Partial<Record<EpisodeTranslationField, string>>>;
  general: Partial<Record<EpisodeGeneralField, string>>;
}

/** The manual links as their inputs hold them; empty means no link on that platform. */
export type EpisodeLinksValues = Record<ManualEpisodePlatform, string>;

export type EpisodeLinksErrors = Partial<Record<ManualEpisodePlatform, string>>;
