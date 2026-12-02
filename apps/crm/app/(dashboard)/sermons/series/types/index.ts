import type { MediaFileDto, SermonSeriesDto } from "@ancla/contracts";

export interface SiteLocales {
  locales: readonly string[];
  defaultLocale: string;
}

/** One language of a series while it is being edited. */
export interface SeriesTranslationValues {
  title: string;
  slug: string;
  /** Once the user types the slug by hand it stops following the title. */
  slugEdited: boolean;
  description: string;
  /** Comma-separated, as the input holds them; split when saving. */
  tagsText: string;
}

export interface SeriesFormValues {
  /** Kept as typed; validated as an integer when saving. */
  order: string;
  /** Blank means "no planned total"; otherwise an integer. */
  plannedCount: string;
  cover: MediaFileDto | null;
  translations: Record<string, SeriesTranslationValues>;
}

export type SeriesField = "title" | "slug" | "description" | "tags";

export interface SeriesFormErrors {
  order?: string;
  plannedCount?: string;
  translations: Record<string, Partial<Record<SeriesField, string>>>;
}

export interface SeriesListData {
  series: readonly SermonSeriesDto[];
  site: SiteLocales;
}
