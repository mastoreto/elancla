import type { SermonPassage } from '@ancla/contracts';

// Past the last verse of any chapter: "to the end of the chapter".
const CHAPTER_END = 999;

/** The verses `[from, to]` of one chapter that the passage covers. */
export function versesIn(
  passage: SermonPassage,
  chapter: number
): [number, number] {
  const { chapter: first, chapterTo, verseFrom, verseTo } = passage;
  const last = chapterTo ?? first;
  const from = chapter === first ? (verseFrom ?? 1) : 1;
  const to =
    chapter === last && verseTo !== undefined
      ? verseTo
      : chapterTo === undefined && verseFrom !== undefined
        ? verseFrom
        : CHAPTER_END;
  return [from, to];
}
