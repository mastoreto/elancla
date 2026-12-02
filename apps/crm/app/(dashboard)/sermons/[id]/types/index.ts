import type { BibleBookCode, PersonProfileDto, RichTextDoc } from "@ancla/contracts";
import type { SermonSeriesOption } from "../../types";

/** What one language of a sermon looks like while it is being edited. */
export interface SermonTranslationValues {
  title: string;
  slug: string;
  /** Once the user types the slug by hand it stops following the title. */
  slugEdited: boolean;
  summary: string;
  /** Comma-separated, as the input holds them; split when saving. */
  tagsText: string;
  preacherNotes: RichTextDoc;
  outline: RichTextDoc;
  seoTitle: string;
  seoDescription: string;
}

/** A passage as its inputs hold it: numbers are strings until the form is saved. */
export interface PassageValues {
  /** Identity of the row in the editor; never sent. */
  key: string;
  /** Empty until a book is chosen. */
  book: BibleBookCode | "";
  chapter: string;
  verseFrom: string;
  chapterTo: string;
  verseTo: string;
}

/** A PDF attachment: the stored snapshot only knows its id, so `name` is what the editor can say. */
export interface AttachmentValues {
  mediaId: string;
  name: string;
}

export interface SermonFormValues {
  /** Editing state by locale. */
  translations: Record<string, SermonTranslationValues>;
  /** Empty means no preacher. */
  preacherProfileId: string;
  /** Empty means the sermon is in no series. */
  seriesId: string;
  /** Position in the series, as the input holds it. */
  seriesOrder: string;
  /** `YYYY-MM-DD`. */
  preachedOn: string;
  passages: PassageValues[];
  featured: boolean;
  /** Own cover (a content image); empty keeps the thumbnail of the platform. */
  coverMediaId: string;
  attachments: AttachmentValues[];
}

export type SermonTranslationField =
  | "title"
  | "slug"
  | "summary"
  | "tags"
  | "preacherNotes"
  | "outline"
  | "seoTitle"
  | "seoDescription";

export type SermonGeneralField =
  | "preacherProfileId"
  | "seriesOrder"
  | "preachedOn"
  | "passages"
  | "cover"
  | "attachments";

export type PassageField = "book" | "chapter" | "verseFrom" | "chapterTo" | "verseTo";

export type PassageErrors = Partial<Record<PassageField, string>>;

export interface SermonFormErrors {
  translations: Record<string, Partial<Record<SermonTranslationField, string>>>;
  general: Partial<Record<SermonGeneralField, string>>;
  /** By `PassageValues.key`. */
  passages: Record<string, PassageErrors>;
}

export interface SiteLocales {
  locales: readonly string[];
  defaultLocale: string;
}

/** The things a sermon points at, loaded once by the page for its selects. */
export interface SermonFormOptions {
  preachers: readonly PersonProfileDto[];
  series: readonly SermonSeriesOption[];
}
