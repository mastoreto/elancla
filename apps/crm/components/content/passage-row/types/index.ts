import type { BibleBookCode } from "@ancla/contracts";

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

export type PassageField = "book" | "chapter" | "verseFrom" | "chapterTo" | "verseTo";

export type PassageErrors = Partial<Record<PassageField, string>>;
