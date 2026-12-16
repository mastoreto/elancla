import { type BibleVersion, fetchBibleChapter } from "@ancla/content";
import type { SermonPassage } from "@ancla/contracts";
import { chapterVerses } from "../utils/chapterVerses";
import {
  formatPassageVerses,
  type PassageVerse,
} from "../utils/formatPassageVerses";
import { isInPassageRange, passageRange } from "../utils/passageRange";

interface YouVersionSource {
  appKey: string;
  version: BibleVersion;
  fetchImpl?: typeof fetch;
}

/**
 * The text of a passage read live from YouVersion, in the same "chapter:verse text" lines as the
 * stored versions. Licensed for display only: it is passed along, never stored. An empty string
 * means YouVersion does not have one of its chapters.
 */
export async function youVersionPassageText(
  passage: SermonPassage,
  { appKey, version, fetchImpl }: YouVersionSource,
): Promise<string> {
  const range = passageRange(passage);
  const chapters: number[] = [];
  for (let n = range.from.chapter; n <= range.to.chapter; n++) chapters.push(n);
  const loaded = await Promise.all(
    chapters.map((chapter) =>
      fetchBibleChapter({
        appKey,
        version,
        book: passage.book,
        chapter,
        fetchImpl,
      }),
    ),
  );
  if (loaded.some((chapter) => chapter === null)) return "";
  const verses: PassageVerse[] = loaded.flatMap((chapter) =>
    chapter ? chapterVerses(chapter.chapter, chapter.blocks) : [],
  );
  return formatPassageVerses(
    verses.filter((verse) => isInPassageRange(range, verse)),
  );
}
