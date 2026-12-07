/** The numeric parts of a sermon passage, as the public API sends them (`null` when not applicable). */
export interface PassageParts {
  chapter: number;
  verseFrom?: number | null;
  chapterTo?: number | null;
  verseTo?: number | null;
}

/**
 * The reference as a preacher cites it: `John 3`, `John 3:16`, `John 3:16-18`, `John 3-4` or
 * `John 3:16-4:2`. `bookName` is already localized. A `verseTo` without `verseFrom` is meaningless
 * and ignored.
 */
export function formatPassage(passage: PassageParts, bookName: string): string {
  const { chapter, verseFrom, chapterTo, verseTo } = passage;
  const start = verseFrom ? `${chapter}:${verseFrom}` : String(chapter);

  if (chapterTo) {
    const end = verseFrom && verseTo ? `${chapterTo}:${verseTo}` : chapterTo;
    return `${bookName} ${start}-${end}`;
  }
  if (verseFrom && verseTo) return `${bookName} ${start}-${verseTo}`;
  return `${bookName} ${start}`;
}
