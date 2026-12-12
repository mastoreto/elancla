import { BIBLE_BOOK_CODES } from "@ancla/contracts";
import type { BibleDataset, BibleVerseRow } from "../../types";

/**
 * The dataset as one row per verse. Verses with no text are skipped: those are numbers the
 * translation folds into the previous verse (the RV1909 numbers 3 John as 14 verses, not 15).
 * Throws when a book of the canon is missing or the dataset has an unknown book, so a wrong file
 * never half-loads.
 */
export function flattenBibleDataset(
  dataset: BibleDataset,
  version: string,
): BibleVerseRow[] {
  const unknown = Object.keys(dataset).filter(
    (book) => !(BIBLE_BOOK_CODES as readonly string[]).includes(book),
  );
  if (unknown.length > 0) {
    throw new Error(`Unknown books in the dataset: ${unknown.join(", ")}`);
  }
  return BIBLE_BOOK_CODES.flatMap((book) => {
    const chapters = dataset[book];
    if (!chapters) throw new Error(`The dataset has no ${book}`);
    return chapters.flatMap((verses, chapterIndex) =>
      verses.flatMap((text, verseIndex) =>
        text.trim() === ""
          ? []
          : [
              {
                version,
                book,
                chapter: chapterIndex + 1,
                verse: verseIndex + 1,
                text,
              },
            ],
      ),
    );
  });
}
