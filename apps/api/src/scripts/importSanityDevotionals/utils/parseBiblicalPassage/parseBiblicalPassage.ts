import { BIBLE_BOOK_NAMES } from "@ancla/content";
import { type SermonPassage, sermonPassage } from "@ancla/contracts";
import { normalizeText } from "../normalizeText";

/** Every book name of every site language, normalized, to its OSIS code. */
const BOOK_BY_NAME = new Map<string, string>(
  Object.values(BIBLE_BOOK_NAMES).flatMap((names) =>
    Object.entries(names).map(
      ([code, name]) => [normalizeText(name), code] as const,
    ),
  ),
);

// "Efesios 2", "Efesios 2:1-9", "Efesios 1-6", "Efesios 2:11-3:2".
const PASSAGE_PATTERN =
  /^(.+?)\s+(\d+)(?::(\d+))?(?:\s*[-–]\s*(\d+)(?::(\d+))?)?$/;

const toNumber = (value: string | undefined): number | undefined =>
  value === undefined ? undefined : Number(value);

/**
 * The free-text passage of a Sanity devotional ("Efésios 2:11-22 ") as the structured passage of
 * the contracts; `null` when the book is unknown or the reference is not valid.
 */
export function parseBiblicalPassage(text: string): SermonPassage | null {
  const match = PASSAGE_PATTERN.exec(normalizeText(text));
  if (!match) return null;
  const [, bookName = "", chapter, verseFrom, rangeEnd, rangeEndVerse] = match;
  const book = BOOK_BY_NAME.get(bookName);
  if (!book) return null;
  const range =
    rangeEnd === undefined
      ? {}
      : rangeEndVerse !== undefined
        ? { chapterTo: toNumber(rangeEnd), verseTo: toNumber(rangeEndVerse) }
        : verseFrom !== undefined
          ? { verseTo: toNumber(rangeEnd) }
          : { chapterTo: toNumber(rangeEnd) };
  const parsed = sermonPassage.safeParse({
    book,
    chapter: toNumber(chapter),
    ...(verseFrom === undefined ? {} : { verseFrom: toNumber(verseFrom) }),
    ...range,
  });
  return parsed.success ? parsed.data : null;
}
