import type { ChallengeReleaseMode } from "@ancla/contracts";
import type { PassageValues } from "@/components/content/passage-row";

export interface EditionTranslationValues {
  title: string;
  subtitle: string;
  description: string;
  seoDescription: string;
  badgeName: string;
}

/** A reading of the edition as its inputs hold it. */
export interface ReadingValues {
  key: string;
  passage: PassageValues;
  startsOn: string;
  endsOn: string;
}

/** What the edition form edits; numbers are strings until it is saved. */
export interface EditionFormValues {
  year: string;
  startsOn: string;
  endsOn: string;
  coverMediaId: string;
  coverName: string;
  coverAlt: string;
  badgeMediaId: string;
  /** What the badge field shows: the uploaded file's name, or "Insignia actual". */
  badgeFileName: string;
  reminderDefaultHour: number;
  /** Kept as loaded; the form to change them comes with the edition editor. */
  releaseMode: ChallengeReleaseMode;
  releaseHour: number;
  translations: Record<string, EditionTranslationValues>;
  readings: ReadingValues[];
}

export type EditionFormErrors = Partial<
  Record<"year" | "startsOn" | "endsOn" | "title" | "readings", string>
>;
