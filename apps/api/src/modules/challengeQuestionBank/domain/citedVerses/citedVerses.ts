import {
  isInPassageRange,
  type PassageRange,
  type VersePosition,
} from "../../../bible";

/** `3:16`, `3:16-18` or `3:16-4:2`, the way the explanations cite a verse. */
const CITATION = /(\d{1,3}):(\d{1,3})(?:\s*[-–]\s*(?:(\d{1,3}):)?(\d{1,3}))?/g;

/**
 * Every verse position a text cites, both ends of a range included. A reference without chapter
 * ("v. 7") cannot be checked and is not returned.
 */
export function findCitedVerses(text: string): VersePosition[] {
  const cited: VersePosition[] = [];
  for (const match of text.matchAll(CITATION)) {
    const [, chapter, verse, endChapter, endVerse] = match;
    cited.push({ chapter: Number(chapter), verse: Number(verse) });
    if (endVerse) {
      cited.push({
        chapter: Number(endChapter ?? chapter),
        verse: Number(endVerse),
      });
    }
  }
  return cited;
}

/** Whether every verse the text cites falls inside the passage of the day. */
export function citesOnlyWithin(range: PassageRange, text: string): boolean {
  return findCitedVerses(text).every((position) =>
    isInPassageRange(range, position),
  );
}
