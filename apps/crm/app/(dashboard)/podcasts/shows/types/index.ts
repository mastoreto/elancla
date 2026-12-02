import type { MediaFileDto } from "@ancla/contracts";

/** One language of a show while it is being edited. */
export interface ShowTranslationValues {
  name: string;
  slug: string;
  /** Once the user types the slug by hand it stops following the name. */
  slugEdited: boolean;
  description: string;
}

export interface ShowFormValues {
  /** Kept as typed; validated as an integer when saving. */
  order: string;
  cover: MediaFileDto | null;
  /** Person profiles with the podcast host role, in the order they were chosen. */
  hostIds: string[];
  translations: Record<string, ShowTranslationValues>;
}

export type ShowField = "name" | "slug" | "description";

export interface ShowFormErrors {
  order?: string;
  hosts?: string;
  translations: Record<string, Partial<Record<ShowField, string>>>;
}

/** A person the show can have as a host. */
export interface HostOption {
  id: string;
  name: string;
}
