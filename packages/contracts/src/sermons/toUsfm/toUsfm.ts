import { bibleChapterVerses } from "../bibleBooks";
import type { SermonPassage } from "../sermonPassage";
import { USFM_BOOK_CODES } from "./usfmBookCodes";

/**
 * The passage as USFM references for the YouVersion API: `EPH.2`, `EPH.2.1-10` or `JHN.3.16`.
 * The API rejects a range that crosses a chapter, so a cross-chapter passage becomes one
 * reference per chapter, in reading order (`JHN.3:16-4:2` -> `JHN.3.16-36`, `JHN.4.1-2`).
 */
export function toUsfm(passage: SermonPassage): string[] {
  const { book, chapter, verseFrom, chapterTo, verseTo } = passage;
  const code = USFM_BOOK_CODES[book];

  if (chapterTo === undefined) {
    return [singleChapterReference(code, chapter, verseFrom, verseTo)];
  }

  const references: string[] = [];
  for (let current = chapter; current <= chapterTo; current += 1) {
    const start = current === chapter ? verseFrom : undefined;
    const end = current === chapterTo ? verseTo : undefined;
    const isWholeChapter = start === undefined && end === undefined;
    references.push(
      singleChapterReference(
        code,
        current,
        isWholeChapter ? undefined : (start ?? 1),
        isWholeChapter ? undefined : (end ?? bibleChapterVerses(book, current)),
      ),
    );
  }
  return references;
}

function singleChapterReference(
  code: string,
  chapter: number,
  verseFrom: number | undefined,
  verseTo: number | undefined,
): string {
  if (verseFrom === undefined) return `${code}.${chapter}`;
  if (verseTo === undefined || verseTo === verseFrom) {
    return `${code}.${chapter}.${verseFrom}`;
  }
  return `${code}.${chapter}.${verseFrom}-${verseTo}`;
}
