import { USFM_BOOK_CODES } from "./data";

/**
 * The Spanish versions the challenge offers, in the order the picker lists them, with their id on
 * YouVersion Platform (the license the church accepted there; RVR1960 is not offered by it).
 */
export const BIBLE_VERSION_IDS = {
  NBLA: 103,
  NVI: 128,
  LBLA: 89,
} as const;

export type BibleVersion = keyof typeof BIBLE_VERSION_IDS;

export const BIBLE_VERSIONS = Object.keys(BIBLE_VERSION_IDS) as BibleVersion[];

export const DEFAULT_BIBLE_VERSION: BibleVersion = "NBLA";

export function isBibleVersion(value: unknown): value is BibleVersion {
  return typeof value === "string" && value in BIBLE_VERSION_IDS;
}

/** A chapter as YouVersion names it (`MAT.11`), or `null` for a book outside the canon. */
export function usfmChapter(book: string, chapter: number): string | null {
  const usfm = USFM_BOOK_CODES[book];
  return usfm ? `${usfm}.${chapter}` : null;
}
