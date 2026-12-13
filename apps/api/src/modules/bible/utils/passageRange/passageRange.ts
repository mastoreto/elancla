import type { SermonPassage } from "@ancla/contracts";

/** A position in a book. */
export interface VersePosition {
  chapter: number;
  verse: number;
}

/** The verses a passage covers, both ends included. */
export interface PassageRange {
  from: VersePosition;
  to: VersePosition;
}

/** Larger than any chapter, so "to the end of the chapter" needs no per-chapter verse table. */
const LAST_VERSE_OF_CHAPTER = Number.MAX_SAFE_INTEGER;

/**
 * The first and last verse a passage names: a whole chapter (`John 3`), a verse (`John 3:16`),
 * verses (`John 3:16-18`), whole chapters (`John 3-4`) or across chapters (`John 3:16-4:2`).
 */
export function passageRange(passage: SermonPassage): PassageRange {
  const { chapter, verseFrom, chapterTo, verseTo } = passage;
  const from = { chapter, verse: verseFrom ?? 1 };
  if (chapterTo !== undefined) {
    return {
      from,
      to: { chapter: chapterTo, verse: verseTo ?? LAST_VERSE_OF_CHAPTER },
    };
  }
  if (verseFrom === undefined) {
    return { from, to: { chapter, verse: LAST_VERSE_OF_CHAPTER } };
  }
  return { from, to: { chapter, verse: verseTo ?? verseFrom } };
}

/** Whether a verse falls inside the range. */
export function isInPassageRange(
  { from, to }: PassageRange,
  { chapter, verse }: VersePosition,
): boolean {
  const afterStart =
    chapter > from.chapter || (chapter === from.chapter && verse >= from.verse);
  const beforeEnd =
    chapter < to.chapter || (chapter === to.chapter && verse <= to.verse);
  return afterStart && beforeEnd;
}
