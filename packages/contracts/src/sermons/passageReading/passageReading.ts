import { bibleChapterVerses } from "../bibleBooks";
import type { SermonPassage } from "../sermonPassage";

export const SECONDS_PER_VERSE = 4;
export const MIN_READING_SECONDS = 30;
export const MAX_READING_SECONDS = 180;
/** Verses assumed for a chapter whose count is unknown (never happens for the canon). */
const FALLBACK_CHAPTER_VERSES = 30;

/** Verses the passage covers, counting whole chapters by the verses of each. */
export function passageVerseCount(passage: SermonPassage): number {
  const { book, chapter, verseFrom, chapterTo, verseTo } = passage;
  const chapterVerses = (number: number): number =>
    bibleChapterVerses(book, number) || FALLBACK_CHAPTER_VERSES;

  if (chapterTo === undefined) {
    if (verseFrom === undefined) return chapterVerses(chapter);
    return (verseTo ?? verseFrom) - verseFrom + 1;
  }

  let total = 0;
  for (let current = chapter; current <= chapterTo; current += 1) {
    const first = current === chapter ? (verseFrom ?? 1) : 1;
    const last =
      current === chapterTo
        ? (verseTo ?? chapterVerses(current))
        : chapterVerses(current);
    total += Math.max(0, last - first + 1);
  }
  return total;
}

/** Least time on a passage before it counts as read: ~4 s per verse, between 30 s and 3 min. */
export function minReadingSeconds(verseCount: number): number {
  const seconds = Math.max(0, verseCount) * SECONDS_PER_VERSE;
  return Math.min(MAX_READING_SECONDS, Math.max(MIN_READING_SECONDS, seconds));
}

export interface ReadingProgress {
  /** The end of the passage text has been scrolled into view. */
  reachedEnd: boolean;
  /** Seconds spent with the passage text on screen. */
  elapsedSeconds: number;
  minSeconds: number;
}

/** The passage counts as read once its end was seen and the minimum time went by. */
export function isPassageRead({
  reachedEnd,
  elapsedSeconds,
  minSeconds,
}: ReadingProgress): boolean {
  return reachedEnd && elapsedSeconds >= minSeconds;
}
