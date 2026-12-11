import type { BlogRichTextDoc, ChallengeDevotionalKind } from "@ancla/contracts";
import type { PassageValues } from "@/components/content/passage-row";

/** A quiz question as its inputs hold it (D-62). */
export interface QuizQuestionValues {
  key: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/** One language of a devotional while it is edited. */
export interface DevotionalTranslationValues {
  title: string;
  slug: string;
  /** Once the user types the slug by hand it stops following the title. */
  slugEdited: boolean;
  excerpt: string;
  body: BlogRichTextDoc;
  seoDescription: string;
  /** Optional questions after the devotional; empty when it has none. */
  quiz: QuizQuestionValues[];
}

/** What the devotional editor edits; numbers are strings until it is saved. */
export interface DevotionalFormValues {
  /** An `article` is a reading; a `quiz` takes a day of its own and has no body. */
  kind: ChallengeDevotionalKind;
  /** For a quiz: the article it is about; empty when it is not linked. */
  linkedDevotionalId: string;
  translations: Record<string, DevotionalTranslationValues>;
  day: string;
  passage: PassageValues;
  authorProfileId: string;
  readingMinutes: string;
  coverMediaId: string;
  coverName: string;
  coverAlt: string;
}

export type DevotionalTranslationField = "title" | "slug" | "body" | "quiz";
export type DevotionalDetailsField = "day" | "passage" | "authorProfileId" | "readingMinutes";

export interface DevotionalFormErrors {
  translations: Record<string, Partial<Record<DevotionalTranslationField, string>>>;
  details: Partial<Record<DevotionalDetailsField, string>>;
}

/** An article of the edition, to link a quiz to it. */
export interface LinkableArticle {
  id: string;
  title: string;
}
