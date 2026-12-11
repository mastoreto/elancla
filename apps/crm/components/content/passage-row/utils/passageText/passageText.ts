import { BIBLE_BOOKS, type BibleBookCode } from "@ancla/contracts";
import { BIBLE_BOOK_NAMES } from "../../data";
import type { PassageValues } from "../../types";

type PassageParts = Omit<PassageValues, "key">;

export type ParsedPassage = { ok: true; parts: PassageParts } | { ok: false; error: string };

// `3`, `3:16`, `3:16-18`, `3-4`, `3:16-4:2` (also `3.16` and en/em dashes).
const REFERENCE = /^(\d+)(?:[:.](\d+))?(?:\s*[-–—]\s*(\d+)(?:[:.](\d+))?)?$/;
const BOOK_AND_REFERENCE = /^(.*?)\s*(\d+(?:[:.]\d+)?(?:\s*[-–—]\s*\d+(?:[:.]\d+)?)?)?$/;

const normalize = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[\s.]/g, "");

const BOOK_KEYS = BIBLE_BOOKS.map(({ code }) => ({
  code,
  name: normalize(BIBLE_BOOK_NAMES[code]),
  osis: normalize(code),
}));

/** Exact Spanish name or OSIS code first, then a prefix that only one book starts with. */
function findBook(text: string): BibleBookCode | null {
  const key = normalize(text);
  if (key === "") return null;
  const exact = BOOK_KEYS.find((book) => book.name === key || book.osis === key);
  if (exact) return exact.code;
  const matches = BOOK_KEYS.filter((book) => book.name.startsWith(key));
  return matches.length === 1 ? (matches[0]?.code ?? null) : null;
}

function referenceParts(reference: string): Omit<PassageParts, "book"> {
  const [, chapter = "", verseFrom, end, endVerse] = REFERENCE.exec(reference) ?? [];
  const empty = { verseFrom: "", chapterTo: "", verseTo: "" };
  if (end === undefined) return { ...empty, chapter, verseFrom: verseFrom ?? "" };
  if (endVerse !== undefined) {
    // A range across chapters names both verses; `3-4:2` starts at verse 1.
    return { chapter, verseFrom: verseFrom ?? "1", chapterTo: end, verseTo: endVerse };
  }
  return verseFrom === undefined
    ? { ...empty, chapter, chapterTo: end }
    : { ...empty, chapter, verseFrom, verseTo: end };
}

/** Reads a typed reference such as `Juan 3:16-18` or `1 sam 3`; the chapter may be left out. */
export function parsePassageText(text: string): ParsedPassage {
  const [, bookText = "", reference] = BOOK_AND_REFERENCE.exec(text.trim()) ?? [];
  const book = findBook(bookText);
  if (!book) return { ok: false, error: `No encontramos el libro "${bookText.trim()}".` };
  const empty = { chapter: "", verseFrom: "", chapterTo: "", verseTo: "" };
  return { ok: true, parts: { book, ...(reference ? referenceParts(reference) : empty) } };
}

/** The passage as it is cited: `Juan 3:16-18`, `Génesis 1-2`, `Efesios 2:1-3:5`. */
export function formatPassageText(passage: PassageParts): string {
  if (passage.book === "") return "";
  const name = BIBLE_BOOK_NAMES[passage.book];
  if (passage.chapter === "") return name;
  const start = passage.verseFrom ? `${passage.chapter}:${passage.verseFrom}` : passage.chapter;
  if (passage.chapterTo) {
    const end = passage.verseTo ? `${passage.chapterTo}:${passage.verseTo}` : passage.chapterTo;
    return `${name} ${start}-${end}`;
  }
  return passage.verseTo ? `${name} ${start}-${passage.verseTo}` : `${name} ${start}`;
}
