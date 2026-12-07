import type { BlogRichTextDoc } from "@ancla/contracts";
import type { PassageValues } from "@/components/content/passage-row";

/** One language of a devotional while it is edited. */
export interface DevotionalTranslationValues {
  title: string;
  slug: string;
  /** Once the user types the slug by hand it stops following the title. */
  slugEdited: boolean;
  excerpt: string;
  body: BlogRichTextDoc;
  seoDescription: string;
}

/** What the devotional editor edits; numbers are strings until it is saved. */
export interface DevotionalFormValues {
  translations: Record<string, DevotionalTranslationValues>;
  day: string;
  passage: PassageValues;
  authorProfileId: string;
  /** `datetime-local` in the browser's zone. */
  publishAt: string;
  readingMinutes: string;
  coverMediaId: string;
  coverName: string;
  coverAlt: string;
}

export type DevotionalTranslationField = "title" | "slug" | "body";
export type DevotionalDetailsField =
  | "day"
  | "passage"
  | "authorProfileId"
  | "publishAt"
  | "readingMinutes";

export interface DevotionalFormErrors {
  translations: Record<string, Partial<Record<DevotionalTranslationField, string>>>;
  details: Partial<Record<DevotionalDetailsField, string>>;
}
